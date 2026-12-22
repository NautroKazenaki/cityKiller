import { useEffect, useState, type ReactNode } from 'react';
import { StageContext, currentStage } from '@/hooks/useStage';

/**
 * Сцена игры. Раньше экран был жёстко 1600×900: на 1366×768 обрезался низ карты,
 * на 2560×1440 всё стояло мелким островом посреди пустого стола. Теперь кадр
 * масштабируется целиком, а по ширине резиновый — лишнее место уходит в правую колонку.
 * На телефоне масштаб не трогаем: там своя раскладка в настоящих пикселях (GameLayout).
 *
 * Модалки с `position: fixed` внутри трансформированного предка позиционируются
 * относительно сцены — поэтому они масштабируются вместе с ней. Их высота задаётся
 * через `var(--stage-h)`, а не `100vh`.
 */
export function Stage({ children }: { children: ReactNode }) {
  const [stage, setStage] = useState(currentStage);

  useEffect(() => {
    const onResize = () => setStage(currentStage());
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  const w = `${stage.width}px`;
  const h = `${stage.height}px`;

  return (
    <StageContext.Provider value={stage}>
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
          data-compact={stage.compact || undefined}
          style={
            {
              position: 'absolute',
              left: 0,
              top: 0,
              width: w,
              height: h,
              transform: `scale(${stage.scale})`,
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
    </StageContext.Provider>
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
