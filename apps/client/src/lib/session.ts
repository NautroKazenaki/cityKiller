import type { PlayerRole } from '@citykiller/shared';

export interface GameSession {
  roomCode: string;
  playerToken: string;
  role: PlayerRole;
  username: string;
  /** Когда вошли в последний раз; у записей старых версий поля нет */
  savedAt?: number;
  /** Партия доиграна: возвращаться не к чему */
  finished?: boolean;
}

const KEY_PREFIX = 'citykiller-session-';
const GUEST_NAME_KEY = 'citykiller-guest-name';

/**
 * Сессия хранится в двух местах:
 * - sessionStorage — своя на каждую вкладку, поэтому две вкладки одного браузера
 *   могут играть за разные роли (удобно и для игры вдвоём за одним компьютером, и для отладки);
 * - localStorage — переживает перезапуск браузера, используется как запасной вариант.
 */
export function saveSession(session: GameSession): void {
  const key = KEY_PREFIX + session.roomCode.toUpperCase();
  const raw = JSON.stringify({ ...session, savedAt: Date.now() });
  try {
    sessionStorage.setItem(key, raw);
  } catch {
    // приватный режим — переживём
  }
  try {
    localStorage.setItem(key, raw);
  } catch {
    // приватный режим — переживём
  }
}

export function loadSession(roomCode: string): GameSession | null {
  const key = KEY_PREFIX + roomCode.toUpperCase();
  for (const store of [sessionStorage, localStorage]) {
    try {
      const raw = store.getItem(key);
      if (raw) return JSON.parse(raw) as GameSession;
    } catch {
      // недоступное хранилище или битый JSON — пробуем следующее
    }
  }
  return null;
}

/** Партии, в которые можно вернуться из меню: недоигранные, свежие сверху */
export function unfinishedSessions(limit = 2): GameSession[] {
  const found: GameSession[] = [];
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (!key?.startsWith(KEY_PREFIX)) continue;
      try {
        const session = JSON.parse(localStorage.getItem(key)!) as GameSession;
        // без даты — запись старой версии: неизвестно, доиграна ли партия
        if (session.savedAt && !session.finished) found.push(session);
      } catch {
        // битая запись — пропускаем
      }
    }
  } catch {
    return [];
  }
  return found.sort((a, b) => b.savedAt! - a.savedAt!).slice(0, limit);
}

function patchSession(roomCode: string, patch: Partial<GameSession>): void {
  const key = KEY_PREFIX + roomCode.toUpperCase();
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return;
    localStorage.setItem(key, JSON.stringify({ ...(JSON.parse(raw) as GameSession), ...patch }));
  } catch {
    // недоступное хранилище или битая запись — предлагать всё равно нечего
  }
}

/** Вернулись в партию: она поднимается в меню наверх */
export function touchSession(roomCode: string): void {
  patchSession(roomCode, { savedAt: Date.now() });
}

/** Партия кончилась или комнаты больше нет — в меню её не предлагаем */
export function closeSession(roomCode: string): void {
  patchSession(roomCode, { finished: true });
}

export function loadGuestName(): string {
  try {
    return localStorage.getItem(GUEST_NAME_KEY) ?? '';
  } catch {
    return '';
  }
}

export function saveGuestName(name: string): void {
  try {
    localStorage.setItem(GUEST_NAME_KEY, name);
  } catch {
    // приватный режим — в следующий раз спросим снова
  }
}
