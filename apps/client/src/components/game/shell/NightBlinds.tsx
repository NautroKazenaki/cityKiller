import { OVERLAY } from '@/design/sceneArt';

/**
 * Ночью на стол ложится тень жалюзи (ART_BRIEF 5.6): полосы лунного света через screen,
 * поверх всего стола и панелей, клики не перехватывает. Появляется и уходит за 1,4 с.
 */
export function NightBlinds({ on }: { on: boolean }) {
  if (!OVERLAY.blinds) return null;
  return (
    <div
      aria-hidden
      style={{
        position: 'absolute',
        inset: 0,
        zIndex: 20,
        pointerEvents: 'none',
        background: `url(${OVERLAY.blinds}) left top / cover no-repeat`,
        mixBlendMode: 'screen',
        // холодный лунный свет, а не тёплая лампа
        filter: 'sepia(.2) hue-rotate(180deg) saturate(.6)',
        opacity: on ? 0.16 : 0,
        transition: 'opacity 1.4s ease-in-out'
      }}
    />
  );
}
