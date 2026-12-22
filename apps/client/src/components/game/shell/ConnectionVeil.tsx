import { useEffect, useState } from 'react';
import { FONT, P, RADIUS, SHADOW } from '@/design/tokens';
import { deskBackground, leatherBackground } from '@/design/textures';

const LINES_CONNECT = ['ВЫЗОВ УЧАСТКА', 'ЛИНИЯ ЗАНЯТА · ПОВТОР', 'СОЕДИНЯЮ С ДЕЖУРНЫМ', 'ПОДНИМАЮ ДЕЛО ИЗ АРХИВА'];
const LINES_LOST = ['СВЯЗЬ ПРЕРВАНА', 'ПЕРЕЗВАНИВАЮ', 'ЛИНИЯ ШУМИТ · ПОВТОР', 'ЖДУ ОТВЕТА УЧАСТКА'];

/**
 * Экран связи: пока сокет не подтвердил вход в комнату — на весь кадр,
 * при обрыве посреди партии — вуаль поверх стола (партия под ней видна, но не кликается).
 * Показывается с задержкой, чтобы мгновенное соединение не мигало заглушкой.
 */
export function ConnectionVeil({ mode, delayMs = 450 }: { mode: 'connect' | 'lost'; delayMs?: number }) {
  const [visible, setVisible] = useState(false);
  const [line, setLine] = useState(0);

  useEffect(() => {
    const show = window.setTimeout(() => setVisible(true), delayMs);
    const tick = window.setInterval(() => setLine(l => l + 1), 1600);
    return () => {
      window.clearTimeout(show);
      window.clearInterval(tick);
    };
  }, [delayMs]);

  const lines = mode === 'connect' ? LINES_CONNECT : LINES_LOST;
  const full = mode === 'connect';

  return (
    <div
      style={{
        position: 'absolute',
        inset: 0,
        zIndex: 90,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: full
          ? deskBackground('oklch(0.2 0.012 55)', 'oklch(0.165 0.011 55)')
          : 'oklch(0.12 0.01 55 / .72)',
        backdropFilter: full ? undefined : 'blur(1.5px) grayscale(.6)',
        opacity: visible ? 1 : 0,
        transition: 'opacity .3s ease',
        pointerEvents: visible || full ? 'auto' : 'none',
        fontFamily: FONT.sans,
        color: P.ink
      }}
    >
      <div
        style={{
          width: 380,
          maxWidth: 'calc(100% - 24px)',
          padding: '22px 24px 20px',
          background: leatherBackground(),
          border: '1px solid oklch(0.3 0.015 55)',
          borderRadius: RADIUS.panel,
          boxShadow: SHADOW.panel,
          textAlign: 'center'
        }}
      >
        {/* телефонная трубка из своего набора глифов: сетка 24, штрих 2 */}
        <svg width="34" height="34" viewBox="0 0 24 24" aria-hidden style={{ display: 'block', margin: '0 auto' }}>
          <path
            d="M5 4h4l2 5-2.5 1.5a11 11 0 005 5L15 13l5 2v4a2 2 0 01-2 2A16 16 0 013 6a2 2 0 012-2z"
            fill="none"
            stroke={mode === 'lost' ? P.blood : P.gold}
            strokeWidth="2"
            strokeLinecap="square"
          />
        </svg>
        <div
          style={{
            marginTop: 12,
            fontFamily: FONT.display,
            fontSize: 26,
            fontWeight: 700,
            textTransform: 'uppercase',
            lineHeight: 1
          }}
        >
          {mode === 'connect' ? 'Связь с участком' : 'Связь потеряна'}
        </div>
        <div
          key={line}
          style={{
            marginTop: 10,
            fontFamily: FONT.mono,
            fontSize: 11,
            letterSpacing: '0.2em',
            color: 'oklch(0.66 0.014 80)',
            animation: 'ck-fade .3s ease-out'
          }}
        >
          {lines[line % lines.length]}
          <span style={{ animation: 'ck-caret 1s steps(1) infinite' }}>_</span>
        </div>
        {mode === 'lost' && (
          <div style={{ marginTop: 12, fontSize: 12.5, lineHeight: 1.5, color: 'oklch(0.72 0.014 80)' }}>
            Партия сохранена на сервере. Как только связь вернётся, игра продолжится с того же места.
          </div>
        )}
      </div>
    </div>
  );
}
