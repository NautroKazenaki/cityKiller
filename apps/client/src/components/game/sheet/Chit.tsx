import { useCallback, useRef, useState, type KeyboardEvent } from 'react';
import type { Citizen } from '@citykiller/shared';
import { FONT, P, SHADOW } from '@/design/tokens';
import { GROUP_CHIT, groupFill, groupRing, monogram } from '@/design/city';
import { GROUP_LABELS, HEIGHT_SHORT } from '@/lib/labels';
import { useStage } from '@/hooks/useStage';
import { portraitUrl } from '@/design/portraits';
import { play } from '@/lib/sound';
import { CitizenHoverCard, HEIGHT_LABEL, SEX_LABEL, SIZE_LABEL } from '../CitizenIntel';

/** Ночные метки убийцы: жертва, испуг, собственная личность */
export type ChitMarker = 'victim' | 'scare' | 'self';

interface ChitProps {
  citizen: Citizen;
  /** Сейчас выбирают жителя, но не этого — он отступает на второй план */
  dimmed: boolean;
  /** Подпись ночной метки сверху: в нижнем ряду компактной карты снизу её обрежет край */
  labelTop?: boolean;
  /** Диаметр: зависит от того, сколько жителей в районе */
  size: number;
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
  size,
  scared,
  token,
  selectable,
  dimmed,
  labelTop = false,
  pending = false,
  marker = null,
  reveal = false,
  register,
  onClick,
  onInspect
}: ChitProps) {
  const { compact } = useStage();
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
  const active = (selectable && !!onClick) || !!onInspect;
  // подпись под жетоном: трём соседям тесно, там буквы мельче
  const captionSize = compact ? (size > 60 ? 15 : 12.5) : 11;
  const about = [
    citizen.job,
    GROUP_LABELS[citizen.group],
    `${SEX_LABEL[citizen.sex]} пол`,
    `${citizen.age} лет`,
    `телосложение ${SIZE_LABEL[citizen.size]}`,
    `рост ${HEIGHT_LABEL[citizen.height]}`,
    scared && 'запуган',
    token && 'жетон слежки',
    marker === 'self' && 'это вы'
  ].filter(Boolean);
  const ring = groupRing(citizen.group);
  const m = marker ? MARKERS[marker] : null;

  return (
    <div
      ref={setNode}
      role={active ? 'button' : 'img'}
      aria-label={about.join(', ')}
      aria-pressed={selectable ? pending || marker === 'victim' || marker === 'scare' : undefined}
      // в обход Tab попадают только те, кого сейчас можно выбрать: досье открывается из папки района
      tabIndex={selectable && onClick ? 0 : -1}
      onKeyDown={(e: KeyboardEvent<HTMLDivElement>) => {
        if (e.key === 'Escape') setHover(false);
        if (!active || (e.key !== 'Enter' && e.key !== ' ')) return;
        e.preventDefault();
        e.currentTarget.click();
      }}
      onFocus={e => e.currentTarget.matches(':focus-visible') && setHover(true)}
      onBlur={() => setHover(false)}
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
        pointerEvents: 'auto',
        flexShrink: 0,
        opacity: dimmed ? 0.5 : 1,
        transition: 'transform .18s ease, opacity .18s ease',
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
              fontSize: compact ? (size > 60 ? 21 : 16) : 14,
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
              fontSize: compact ? (size > 60 ? 16 : 13) : 11.5,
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
              // подпись читается и поверх штриховки испуга
              zIndex: 1,
              transform: 'translateX(-50%)',
              padding: '0 3px',
              borderRadius: 2,
              background: P.paper,
              border: `1px solid ${ring}`,
              fontFamily: FONT.mono,
              fontSize: captionSize,
              fontWeight: 600,
              letterSpacing: '-0.02em',
              lineHeight: 1.15,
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
              fontSize: Math.round(size * 0.41),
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
              fontSize: compact ? captionSize : 9.5,
              fontWeight: 600,
              letterSpacing: 0,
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

      {/* Испуг: фиолетовая штриховка поверх жетона — его сейчас бесполезно спрашивать */}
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
              'repeating-linear-gradient(135deg, oklch(0.36 0.13 300 / .68) 0 3px, oklch(0.36 0.13 300 / .18) 3px 8px)',
            pointerEvents: 'none'
          }}
        />
      )}

      {/* Доступен для действия */}
      {selectable && !m && (
        <span
          style={{
            position: 'absolute',
            inset: -6,
            borderRadius: 9999,
            border: `3px solid ${pending ? 'oklch(0.86 0.15 85)' : 'oklch(0.76 0.15 78)'}`,
            boxShadow: `0 0 0 1.5px oklch(0.24 0.03 60 / .85), 0 0 ${pending ? 16 : 9}px oklch(0.8 0.15 80 / .9)`,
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
              [m.top || labelTop ? 'top' : 'bottom']: m.top || labelTop ? -24 : -23,
              transform: 'translateX(-50%)',
              fontFamily: FONT.mono,
              fontSize: compact ? 14 : 11,
              fontWeight: 600,
              letterSpacing: '0.04em',
              lineHeight: 1.1,
              textShadow: '0 1px 3px oklch(0.15 0.03 285 / .9)',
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
      {hover && !compact && <CitizenHoverCard citizen={citizen} anchor={ref} scared={scared} />}

      {/* Жетон полиции */}
      {token && (
        <span
          title="Жетон полиции"
          style={{
            position: 'absolute',
            right: -5,
            top: -5,
            width: compact ? 26 : 19,
            height: compact ? 26 : 19,
            borderRadius: 9999,
            background: P.police,
            border: '1.5px solid oklch(0.9 0.03 250)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontFamily: FONT.mono,
            fontSize: compact ? 15 : 11,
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
