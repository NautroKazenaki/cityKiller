import { useCallback, useRef, useState } from 'react';
import type { Citizen } from '@citykiller/shared';
import { FONT, P, SHADOW } from '@/design/tokens';
import { GROUP_CHIT, groupFill, groupRing, monogram } from '@/design/city';
import { HEIGHT_SHORT } from '@/lib/labels';
import { portraitUrl } from '@/design/portraits';
import { play } from '@/lib/sound';
import { CitizenHoverCard } from '../CitizenIntel';

/** Ночные метки убийцы: жертва, испуг, собственная личность */
export type ChitMarker = 'victim' | 'scare' | 'self';

interface ChitProps {
  citizen: Citizen;
  /** Один житель в районе — жетон крупнее (52 px), два-три — по 46 px */
  big: boolean;
  scared: boolean;
  token: boolean;
  selectable: boolean;
  /** Выбран для текущего перемещения */
  pending?: boolean;
  marker?: ChitMarker | null;
  /** Alt или кнопка «Признаки»: вместо инициала — пол, возраст, телосложение, рост */
  reveal?: boolean;
  /** Регистрация узла для FLIP-переезда между районами */
  register?: (el: HTMLElement | null) => void;
  onClick?: () => void;
  /** Клик вне режима выбора: открыть досье (клик уходит и в район — выбор района не ломается) */
  onInspect?: () => void;
}

const MARKERS: Record<
  ChitMarker,
  { inset: number; border: string; shadow?: string; label: string; labelFg: string; top?: boolean }
> = {
  victim: {
    inset: -7,
    border: `3px solid ${P.blood}`,
    shadow: '0 0 0 3px oklch(0.58 0.16 27 / .25)',
    label: 'ЖЕРТВА',
    labelFg: 'oklch(0.8 0.14 30)'
  },
  scare: {
    inset: -5,
    border: '2.5px dashed oklch(0.7 0.12 300)',
    label: 'ИСПУГ',
    labelFg: 'oklch(0.78 0.1 300)'
  },
  self: {
    inset: -8,
    border: `2px solid ${P.gold}`,
    label: 'ЭТО ВЫ',
    labelFg: 'oklch(0.8 0.11 80)',
    top: true
  }
};

/**
 * Жетон жителя: кольцо — цвет жителя, ядро — бумага, инициал профессии — display,
 * под ним группа моно-шрифтом. Состояния — накладки поверх жетона, а не иконки рядом.
 */
export function Chit({
  citizen,
  big,
  scared,
  token,
  selectable,
  pending = false,
  marker = null,
  reveal = false,
  register,
  onClick,
  onInspect
}: ChitProps) {
  const [hover, setHover] = useState(false);
  const ref = useRef<HTMLDivElement | null>(null);
  // стабильный ref-колбэк: инлайновый пересоздавался на каждой отрисовке, и карточка
  // по наведению в момент расчёта позиции видела пустую ссылку на жетон
  const registerRef = useRef(register);
  registerRef.current = register;
  const setNode = useCallback((el: HTMLDivElement | null) => {
    ref.current = el;
    registerRef.current?.(el);
  }, []);
  const photo = portraitUrl(citizen.id);
  // Крупнее прежнего (52/46): на маленьком жетоне подпись группы была нечитаемой
  const size = big ? 58 : 52;
  const ring = groupRing(citizen.group);
  const m = marker ? MARKERS[marker] : null;

  return (
    <div
      ref={setNode}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      onClick={
        selectable && onClick
          ? e => {
              e.stopPropagation();
              play('tick');
              onClick();
            }
          : onInspect
            ? () => {
                play('paper');
                onInspect();
              }
            : undefined
      }
      style={{
        position: 'relative',
        width: size,
        height: size,
        borderRadius: 9999,
        background: groupFill(citizen.group),
        border: `3px solid ${ring}`,
        boxShadow: SHADOW.card,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        cursor: selectable || onInspect ? 'pointer' : 'default',
        flexShrink: 0,
        transition: 'transform .18s ease',
        // жетон чуть приподнимается под рукой — как картонка на столе
        transform: pending ? 'translateY(-3px)' : hover ? 'translateY(-2px)' : 'none',
        overflow: 'visible'
      }}
    >
      {reveal ? (
        <>
          <span
            style={{
              fontFamily: FONT.mono,
              fontSize: big ? 13 : 12,
              fontWeight: 700,
              lineHeight: 1,
              color: P.paperInk,
              whiteSpace: 'nowrap'
            }}
          >
            {citizen.sex === 'male' ? '♂' : '♀'}
            {citizen.age}
          </span>
          <span
            style={{
              fontFamily: FONT.mono,
              fontSize: 9.5,
              fontWeight: 600,
              lineHeight: 1,
              color: 'oklch(0.3 0.03 60)',
              marginTop: 3,
              whiteSpace: 'nowrap'
            }}
          >
            {citizen.size}·{HEIGHT_SHORT[citizen.height].replace('.', '')}
          </span>
        </>
      ) : photo ? (
        <>
          <img
            src={photo}
            alt=""
            draggable={false}
            style={{
              position: 'absolute',
              inset: 0,
              width: '100%',
              height: '100%',
              borderRadius: 9999,
              objectFit: 'cover',
              objectPosition: '50% 28%',
              filter: 'sepia(.35) saturate(.8) contrast(1.05)'
            }}
          />
          <span
            style={{
              position: 'absolute',
              left: '50%',
              bottom: -8,
              transform: 'translateX(-50%)',
              padding: '1px 4px',
              borderRadius: 2,
              background: P.paper,
              border: `1px solid ${ring}`,
              fontFamily: FONT.mono,
              fontSize: 8.5,
              fontWeight: 600,
              lineHeight: 1.2,
              color: 'oklch(0.32 0.03 60)',
              whiteSpace: 'nowrap'
            }}
          >
            {GROUP_CHIT[citizen.group]}
          </span>
        </>
      ) : (
        <>
          <span
            style={{
              fontFamily: FONT.display,
              fontSize: big ? 24 : 21,
              fontWeight: 800,
              lineHeight: 0.85,
              color: P.paperInk
            }}
          >
            {monogram(citizen.job)}
          </span>
          <span
            style={{
              fontFamily: FONT.mono,
              fontSize: 9,
              fontWeight: 600,
              letterSpacing: '0.02em',
              color: 'oklch(0.32 0.03 60)',
              marginTop: 2,
              maxWidth: size - 8,
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              whiteSpace: 'nowrap'
            }}
          >
            {GROUP_CHIT[citizen.group]}
          </span>
        </>
      )}

      {/* Испуг: штриховка поверх жетона */}
      {scared && (
        <span
          style={{
            position: 'absolute',
            left: -2,
            right: -2,
            top: -2,
            bottom: -2,
            borderRadius: 9999,
            background:
              'repeating-linear-gradient(135deg, oklch(0.58 0.16 27 / .32) 0 2px, transparent 2px 5px)',
            pointerEvents: 'none'
          }}
        />
      )}

      {/* Доступен для действия */}
      {selectable && !m && (
        <span
          style={{
            position: 'absolute',
            inset: -4,
            borderRadius: 9999,
            border: `2px solid ${pending ? P.gold : 'oklch(0.72 0.12 78 / .55)'}`,
            pointerEvents: 'none'
          }}
        />
      )}

      {/* Ночная метка убийцы */}
      {m && (
        <>
          <span
            style={{
              position: 'absolute',
              inset: m.inset,
              borderRadius: 9999,
              border: m.border,
              boxShadow: m.shadow,
              pointerEvents: 'none'
            }}
          />
          <span
            style={{
              position: 'absolute',
              left: '50%',
              [m.top ? 'top' : 'bottom']: m.top ? -22 : -24,
              transform: 'translateX(-50%)',
              fontFamily: FONT.mono,
              fontSize: 8,
              letterSpacing: '0.16em',
              color: m.labelFg,
              whiteSpace: 'nowrap',
              pointerEvents: 'none'
            }}
          >
            {m.label}
          </span>
        </>
      )}

      {/* Учётная карточка по наведению — в слое сцены, край карты её не режет */}
      {hover && <CitizenHoverCard citizen={citizen} anchor={ref} scared={scared} />}

      {/* Жетон полиции */}
      {token && (
        <span
          title="Жетон полиции"
          style={{
            position: 'absolute',
            right: -5,
            top: -5,
            width: 16,
            height: 16,
            borderRadius: 9999,
            background: P.police,
            border: '1.5px solid oklch(0.9 0.03 250)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontFamily: FONT.mono,
            fontSize: 8,
            fontWeight: 600,
            color: '#fff',
            boxShadow: '0 2px 3px rgba(0,0,0,.45)'
          }}
        >
          Ж
        </span>
      )}
    </div>
  );
}
