import { useEffect, useState, type ReactNode } from 'react';

/** Макет нарисован под 1600×900: под этот кадр и масштабируем */
const DESIGN_W = 1600;
const DESIGN_H = 900;
const MIN_SCALE = 0.55;
const MAX_SCALE = 1.5;

function computeScale(): number {
  if (typeof window === 'undefined') return 1;
  const s = Math.min(window.innerWidth / DESIGN_W, window.innerHeight / DESIGN_H);
  return Math.min(MAX_SCALE, Math.max(MIN_SCALE, s));
}

/**
 * Сцена игры. Раньше экран был жёстко 1600×900: на 1366×768 обрезался низ карты,
 * на 2560×1440 всё стояло мелким островом посреди пустого стола. Теперь кадр
 * масштабируется целиком, а по ширине резиновый — лишнее место уходит в правую колонку.
 *
 * Модалки с `position: fixed` внутри трансформированного предка позиционируются
 * относительно сцены — поэтому они масштабируются вместе с ней. Их высота задаётся
 * через `var(--stage-h)`, а не `100vh`.
 */
export function Stage({ children }: { children: ReactNode }) {
  const [scale, setScale] = useState(computeScale);

  useEffect(() => {
    const onResize = () => setScale(computeScale());
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  const w = `calc(100vw / ${scale})`;
  const h = `calc(100vh / ${scale})`;

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        overflow: 'hidden',
        background: 'oklch(0.165 0.011 55)'
      }}
    >
      <div
        id="ck-stage"
        style={
          {
            position: 'absolute',
            left: 0,
            top: 0,
            width: w,
            height: h,
            transform: `scale(${scale})`,
            transformOrigin: '0 0',
            overflow: 'hidden',
            '--stage-w': w,
            '--stage-h': h
          } as React.CSSProperties
        }
      >
        {children}
      </div>
    </div>
  );
}

/** Во сколько раз сцена увеличена относительно экранных пикселей */
export function stageScale(el: Element | null = document.getElementById('ck-stage')): number {
  if (!el || !(el instanceof HTMLElement) || !el.offsetWidth) return 1;
  return el.getBoundingClientRect().width / el.offsetWidth || 1;
}

/** Экранные координаты → координаты внутри сцены (для всплывающих карточек) */
export function toStagePoint(x: number, y: number): { x: number; y: number } {
  const stage = document.getElementById('ck-stage');
  if (!stage) return { x, y };
  const r = stage.getBoundingClientRect();
  const k = stageScale(stage);
  return { x: (x - r.left) / k, y: (y - r.top) / k };
}
