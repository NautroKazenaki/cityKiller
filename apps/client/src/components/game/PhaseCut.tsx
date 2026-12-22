import { useEffect, useRef, useState } from 'react';
import type { GamePhase } from '@citykiller/shared';
import { FONT, P } from '@/design/tokens';
import { PHASE_ART } from '@/design/sceneArt';
import { getPrefs, prefersReducedMotion } from '@/lib/prefs';
import { useStage } from '@/hooks/useStage';

/** Длительность перебивки: 1,2 с на экране (ART_BRIEF 2.3) */
export const PHASE_CUT_MS = 1200;

const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'];

function roman(n: number): string {
  return ROMAN[n - 1] ?? String(n);
}

function titles(phase: GamePhase, turn: number): { title: string; sub: string } | null {
  switch (phase) {
    case 'night':
      return { title: `Ночь ${roman(turn)}`, sub: 'ГОРОД СПИТ · УБИЙЦА НЕТ' };
    case 'relocation':
      return { title: 'Место преступления', sub: 'ПОЛИЦИЯ ОЦЕПЛЯЕТ КВАРТАЛ' };
    case 'day':
      return { title: `День ${roman(turn)}`, sub: 'ДЕТЕКТИВ ВЫХОДИТ НА СЛЕД' };
    case 'city':
      return { title: 'Город', sub: 'ЖИТЕЛИ ПРИХОДЯТ В ДВИЖЕНИЕ' };
    case 'accusation':
      return { title: 'Обвинение', sub: 'ПЯТАЯ ЖЕРТВА · ПОРА НАЗВАТЬ ИМЯ' };
    default:
      return null;
  }
}

/** Будет ли перебивка при переходе в эту фазу — газета ждёт её окончания */
export function phaseCutPlays(phase: GamePhase): boolean {
  return getPrefs().phaseCuts && !prefersReducedMotion() && !!PHASE_ART[phase];
}

interface PhaseCutProps {
  gameId: string;
  phase: GamePhase;
  turnNumber: number;
}

/**
 * Кинематографичная перебивка при смене фазы: картинка фазы на весь экран и крупное
 * «НОЧЬ II». Не на первом показе партии (вход и переподключение), не перехватывает
 * клики, отключается в шапке и при prefers-reduced-motion.
 */
export function PhaseCut({ gameId, phase, turnNumber }: PhaseCutProps) {
  const prev = useRef<{ gameId: string; phase: GamePhase } | null>(null);
  const [cut, setCut] = useState<{ key: number; phase: GamePhase; turn: number } | null>(null);

  useEffect(() => {
    const before = prev.current;
    prev.current = { gameId, phase };
    if (!before || before.gameId !== gameId || before.phase === phase) return;
    if (!phaseCutPlays(phase)) return;
    setCut({ key: Date.now(), phase, turn: turnNumber });
  }, [gameId, phase, turnNumber]);

  useEffect(() => {
    if (!cut) return;
    const t = window.setTimeout(() => setCut(null), PHASE_CUT_MS);
    return () => window.clearTimeout(t);
  }, [cut]);

  const { compact, width } = useStage();
  if (!cut) return null;
  const art = PHASE_ART[cut.phase];
  const text = titles(cut.phase, cut.turn);
  if (!art || !text) return null;

  return (
    <div
      key={cut.key}
      aria-live="polite"
      style={{
        position: 'absolute',
        inset: 0,
        zIndex: 80,
        overflow: 'hidden',
        pointerEvents: 'none',
        background: 'oklch(0.1 0.01 55)',
        animation: `ck-cut ${PHASE_CUT_MS}ms ease-in-out both`
      }}
    >
      <div
        aria-hidden
        style={{
          position: 'absolute',
          inset: 0,
          background: `url(${art}) center / cover no-repeat`,
          animation: `ck-cut-push ${PHASE_CUT_MS}ms ease-out both`
        }}
      />
      {/* затемнение к центру: надпись ложится на спокойное тёмное поле */}
      <div
        aria-hidden
        style={{
          position: 'absolute',
          inset: 0,
          background:
            'radial-gradient(ellipse 60% 45% at 50% 50%, oklch(0.1 0.01 55 / .62), oklch(0.1 0.01 55 / .2) 70%, oklch(0.1 0.01 55 / .55) 100%)'
        }}
      />
      <div
        style={{
          position: 'absolute',
          inset: 0,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 14,
          textAlign: 'center'
        }}
      >
        <div
          style={{
            fontFamily: FONT.display,
            fontSize: compact ? Math.min(72, width / 6.5) : 112,
            fontWeight: 800,
            lineHeight: 0.9,
            letterSpacing: '0.04em',
            textTransform: 'uppercase',
            color: cut.phase === 'relocation' || cut.phase === 'accusation' ? P.blood : P.ink,
            textShadow: '0 4px 30px rgba(0,0,0,.7)'
          }}
        >
          {text.title}
        </div>
        <div
          style={{
            fontFamily: FONT.mono,
            fontSize: 13,
            letterSpacing: compact ? '0.12em' : '0.38em',
            color: 'oklch(0.78 0.03 80)',
            textShadow: '0 2px 12px rgba(0,0,0,.8)'
          }}
        >
          {text.sub}
        </div>
      </div>
    </div>
  );
}
