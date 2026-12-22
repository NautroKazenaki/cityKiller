import { Injectable, OnModuleInit } from '@nestjs/common';
import {
  GameState,
  GameView,
  PlayerRole,
  createGame,
  viewForDetective,
  viewForKiller
} from '@citykiller/shared';
import { randomBytes, randomUUID } from 'crypto';
import { PersistenceService } from './persistence.service';

export interface PlayerSlot {
  token: string;
  username: string;
  socketId: string | null;
  /** Ботом управляет сервер: он не подключается сокетом и всегда «на месте» */
  isBot?: boolean;
  /** Аккаунт игрока; нет — гость, партия в статистику не попадёт */
  userId?: string | null;
}

export interface Room {
  roomCode: string;
  state: GameState | null;
  players: Partial<Record<PlayerRole, PlayerSlot>>;
}

export const BOT_NAME: Record<PlayerRole, string> = {
  detective: 'Инспектор Кроу',
  killer: 'Тень'
};

function generateRoomCode(): string {
  // 5 символов без похожих букв
  const alphabet = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  const bytes = randomBytes(5);
  return [...bytes].map(b => alphabet[b % alphabet.length]).join('');
}

@Injectable()
export class RoomsService implements OnModuleInit {
  private readonly rooms = new Map<string, Room>();

  constructor(private readonly persistence: PersistenceService) {}

  /** Восстановление незаконченных партий после перезапуска сервера */
  onModuleInit(): void {
    for (const stored of this.persistence.loadUnfinishedRooms()) {
      const room: Room = {
        roomCode: stored.roomCode,
        state: stored.state,
        players: {}
      };
      if (stored.detectiveToken) {
        room.players.detective = {
          token: stored.detectiveToken,
          username: stored.detectiveName ?? 'Детектив',
          socketId: null,
          userId: stored.detectiveUserId
        };
      }
      if (stored.killerToken) {
        room.players.killer = {
          token: stored.killerToken,
          username: stored.killerName ?? 'Убийца',
          socketId: null,
          userId: stored.killerUserId
        };
      }
      // слот бота восстанавливаем ботом, иначе после перезапуска сервера партия зависнет
      if (stored.botRole && room.players[stored.botRole]) {
        room.players[stored.botRole]!.isBot = true;
      } else if (stored.vsBot) {
        for (const role of ['detective', 'killer'] as PlayerRole[]) {
          const slot = room.players[role];
          if (slot && !slot.userId && slot.username === BOT_NAME[role]) slot.isBot = true;
        }
      }
      this.rooms.set(room.roomCode, room);
    }
  }

  createRoom(
    username: string,
    role: PlayerRole,
    socketId: string,
    withBot = false,
    userId: string | null = null
  ): { room: Room; token: string } {
    let roomCode = generateRoomCode();
    while (this.rooms.has(roomCode)) {
      roomCode = generateRoomCode();
    }
    const token = randomUUID();
    const room: Room = {
      roomCode,
      state: null,
      players: {
        [role]: { token, username, socketId, userId }
      }
    };

    // Партия против бота начинается сразу: второй слот занимает сервер
    if (withBot) {
      const botRole: PlayerRole = role === 'detective' ? 'killer' : 'detective';
      room.players[botRole] = {
        token: randomUUID(),
        username: BOT_NAME[botRole],
        socketId: null,
        isBot: true
      };
      room.state = createGame(randomUUID());
    }

    this.rooms.set(roomCode, room);
    if (room.state) this.saveRoom(room);
    return { room, token };
  }

  /** Роль, за которую в этой комнате играет бот */
  botRole(room: Room): PlayerRole | null {
    for (const role of ['detective', 'killer'] as PlayerRole[]) {
      if (room.players[role]?.isBot) return role;
    }
    return null;
  }

  joinRoom(
    roomCode: string,
    username: string,
    socketId: string,
    userId: string | null = null
  ): { room: Room; token: string; role: PlayerRole } | { error: string } {
    const room = this.rooms.get(roomCode.toUpperCase());
    if (!room) return { error: 'Комната не найдена' };

    const freeRole: PlayerRole | null = !room.players.detective
      ? 'detective'
      : !room.players.killer
        ? 'killer'
        : null;
    if (!freeRole) return { error: 'Комната уже заполнена' };

    // иначе одна учётка набивала бы себе статистику, играя сама с собой
    const other = room.players[freeRole === 'detective' ? 'killer' : 'detective'];
    if (userId && other?.userId === userId) {
      return { error: 'Нельзя играть против самого себя под одним аккаунтом' };
    }

    const token = randomUUID();
    room.players[freeRole] = { token, username, socketId, userId };

    // Оба игрока на месте — создаём партию
    if (!room.state && room.players.detective && room.players.killer) {
      room.state = createGame(randomUUID());
      this.saveRoom(room);
    }
    return { room, token, role: freeRole };
  }

  rejoin(
    roomCode: string,
    token: string,
    socketId: string
  ): { room: Room; role: PlayerRole } | { error: string } {
    const room = this.rooms.get(roomCode.toUpperCase());
    if (!room) return { error: 'Комната не найдена' };
    for (const role of ['detective', 'killer'] as PlayerRole[]) {
      const slot = room.players[role];
      if (slot && slot.token === token) {
        slot.socketId = socketId;
        return { room, role };
      }
    }
    return { error: 'Игрок не найден в этой комнате' };
  }

  getRoom(roomCode: string): Room | undefined {
    return this.rooms.get(roomCode.toUpperCase());
  }

  /**
   * Сокет отключился или ушёл в другую комнату (current): в остальных комнатах
   * он больше не на месте. Клиент держит один сокет на все партии, поэтому без
   * этого в новую игру приходили бы состояния старой, а обрыв связи замечала бы
   * только первая комната. Возвращает комнаты, где что-то изменилось.
   */
  releaseSocket(socketId: string, current?: Room): Room[] {
    const left: Room[] = [];
    for (const room of this.rooms.values()) {
      if (room === current) continue;
      for (const role of ['detective', 'killer'] as PlayerRole[]) {
        const slot = room.players[role];
        if (slot?.socketId === socketId) {
          slot.socketId = null;
          left.push(room);
        }
      }
    }
    return left;
  }

  viewFor(room: Room, role: PlayerRole): GameView | null {
    if (!room.state) return null;
    return role === 'detective' ? viewForDetective(room.state) : viewForKiller(room.state);
  }

  saveRoom(room: Room): void {
    if (!room.state) return;
    this.persistence.saveRoom({
      roomCode: room.roomCode,
      state: room.state,
      detectiveToken: room.players.detective?.token ?? null,
      killerToken: room.players.killer?.token ?? null,
      detectiveName: room.players.detective?.username ?? null,
      killerName: room.players.killer?.username ?? null,
      detectiveUserId: room.players.detective?.userId ?? null,
      killerUserId: room.players.killer?.userId ?? null,
      vsBot: this.botRole(room) !== null,
      botRole: this.botRole(room)
    });
  }
}
