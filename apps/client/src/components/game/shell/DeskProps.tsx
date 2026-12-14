import type { CSSProperties } from 'react';
import { PROPS } from '@/design/propsArt';

type Variant = 'lobby' | 'card' | 'profile';

interface Item {
  src: string | undefined;
  style: CSSProperties;
}

/** Предметы на столе: тёмный стол под лампой, свет приглушён, лишний цвет снят */
const LIT = 'brightness(.86) saturate(.8)';

function items(variant: Variant): Item[] {
  const lamp: Item = {
    src: PROPS.lamp,
    style: { left: -70, top: -60, width: 300, transform: 'rotate(14deg)', filter: 'brightness(.9) saturate(.5) sepia(.25)' }
  };
  const cup: Item = { src: PROPS.cup, style: { right: '6%', top: '14%', width: 168, transform: 'rotate(-18deg)', filter: LIT } };
  const ashtray: Item = { src: PROPS.ashtray, style: { left: '5%', bottom: -36, width: 196, filter: LIT } };
  const pen: Item = { src: PROPS.pen, style: { right: '4%', bottom: '5%', width: 210, transform: 'rotate(28deg)', filter: LIT } };
  if (variant === 'card') return [lamp, cup];
  if (variant === 'profile') {
    // кабинет шириной 1120 по центру: предметы прижаты к самым краям, в боковые поля
    return [
      { ...lamp, style: { ...lamp.style, left: -120, top: -70, width: 290 } },
      { ...ashtray, style: { ...ashtray.style, left: 10 } },
      { ...cup, style: { ...cup.style, right: 12, top: '20%', width: 160 } },
      { ...pen, style: { ...pen.style, right: 8, width: 190 } }
    ];
  }
  return [lamp, ashtray, cup, pen];
}

/**
 * Реквизит стола по краям экранов, где за карточкой видна столешница (ART_BRIEF 5.11).
 * Лежит под содержимым и не ловит клики. На узких экранах кабинета прячется (см. index.css),
 * чтобы не лезть под текст.
 */
export function DeskProps({ variant }: { variant: Variant }) {
  const list = items(variant).filter(i => i.src);
  if (list.length === 0) return null;
  return (
    <div
      aria-hidden
      className={variant === 'profile' ? 'ck-desk-props' : undefined}
      style={{
        position: variant === 'profile' ? 'fixed' : 'absolute',
        inset: 0,
        zIndex: 0,
        overflow: 'hidden',
        pointerEvents: 'none'
      }}
    >
      {PROPS.lamp && (
        // тёплое пятно под абажуром: свет лампы на столе, а не только над центром
        <div
          style={{
            position: 'absolute',
            left: -60,
            top: 40,
            width: 560,
            height: 420,
            background: 'radial-gradient(ellipse 50% 50% at 45% 40%, oklch(0.78 0.08 80 / .1), transparent 70%)'
          }}
        />
      )}
      {list.map((i, k) => (
        <img
          key={k}
          src={i.src}
          alt=""
          draggable={false}
          style={{ position: 'absolute', height: 'auto', userSelect: 'none', ...i.style }}
        />
      ))}
    </div>
  );
}
