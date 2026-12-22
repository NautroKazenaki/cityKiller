import type { GamePhase, PlayerRole } from '@citykiller/shared';

/** Чей ход сейчас по фазе; в фазе Города ходят по очереди */
export function activeRole(phase: GamePhase): PlayerRole | null {
  if (phase === 'night') return 'killer';
  if (phase === 'setup' || phase === 'relocation' || phase === 'day' || phase === 'accusation') {
    return 'detective';
  }
  return null;
}

/** Короткое имя фазы с номером хода: «НОЧЬ 3» */
export function phaseLabel(phase: GamePhase, turn: number): string {
  switch (phase) {
    case 'setup':
      return 'РАССТАНОВКА';
    case 'night':
      return `НОЧЬ ${turn}`;
    case 'relocation':
      return 'МЕСТО ПРЕСТ.';
    case 'day':
      return `ДЕНЬ ${turn}`;
    case 'city':
      return 'ГОРОД';
    case 'accusation':
      return 'ОБВИНЕНИЕ';
    default:
      return 'ДЕЛО ЗАКРЫТО';
  }
}

/** Состояние игрока: свой ход — «ВАШ ХОД», чужой — «ХОДИТ» */
export function statusFor(phase: GamePhase, role: PlayerRole, turn: number, you: boolean): string {
  if (phase === 'finished') return 'ДЕЛО ЗАКРЫТО';
  if (phase === 'city') return 'ФАЗА ГОРОДА';
  if (activeRole(phase) !== role) return role === 'killer' ? 'ЖДЁТ НОЧИ' : 'ЖДЁТ ДНЯ';
  const what = phase === 'relocation' ? 'РАССЕЛЕНИЕ' : phaseLabel(phase, turn);
  return `${you ? 'ВАШ ХОД' : 'ХОДИТ'} · ${what}`;
}
