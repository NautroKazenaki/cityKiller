import type { CSSProperties } from 'react';
import type { Citizen } from '@citykiller/shared';
import { FONT, P } from '@/design/tokens';
import { groupFill, groupRing, monogram } from '@/design/city';
import { portraitUrl } from '@/design/portraits';

interface PortraitProps {
  citizen: Citizen;
  size: number;
  /** Круг (жетон, строка списка) или карточка-фото 3:4 (досье, газета) */
  shape?: 'round' | 'photo';
  /** Толщина кольца цвета группы; 0 — без кольца */
  ring?: number;
  dead?: boolean;
  scared?: boolean;
  style?: CSSProperties;
}

/**
 * Лицо жителя. С файлом портрета — сепийное фото, без файла — монограмма профессии
 * на бумаге цвета группы. Цвет группы остаётся кольцом в обоих случаях.
 */
export function Portrait({
  citizen,
  size,
  shape = 'round',
  ring = 2.5,
  dead = false,
  scared = false,
  style
}: PortraitProps) {
  const url = portraitUrl(citizen.id);
  const round = shape === 'round';
  const w = size;
  const h = round ? size : Math.round(size * 1.25);

  return (
    <div
      style={{
        position: 'relative',
        width: w,
        height: h,
        flexShrink: 0,
        borderRadius: round ? 9999 : 2,
        border: ring > 0 ? `${ring}px solid ${groupRing(citizen.group)}` : undefined,
        background: url ? 'oklch(0.3 0.02 60)' : groupFill(citizen.group, round ? 20 : 14),
        overflow: 'hidden',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        ...style
      }}
    >
      {url ? (
        <img
          src={url}
          alt=""
          draggable={false}
          style={{
            width: '100%',
            height: '100%',
            objectFit: 'cover',
            objectPosition: '50% 30%',
            filter: dead
              ? 'grayscale(1) contrast(1.1) brightness(.8)'
              : 'sepia(.35) saturate(.8) contrast(1.05)'
          }}
        />
      ) : (
        <>
          {/* «фото» без фотографии: силуэт головы и плеч под монограммой */}
          {!round && (
            <svg
              viewBox="0 0 100 125"
              style={{ position: 'absolute', inset: 0, width: '100%', height: '100%' }}
              aria-hidden
            >
              <defs>
                <radialGradient id={`ck-ph-${citizen.id}`} cx="35%" cy="25%" r="80%">
                  <stop offset="0" stopColor="oklch(0.97 0.015 85)" />
                  <stop offset="1" stopColor="oklch(0.8 0.03 75)" />
                </radialGradient>
              </defs>
              <rect width="100" height="125" fill={`url(#ck-ph-${citizen.id})`} opacity=".55" />
              <ellipse cx="50" cy="52" rx="20" ry="24" fill="oklch(0.35 0.03 60 / .16)" />
              <path d="M10 125c2-26 18-38 40-38s38 12 40 38z" fill="oklch(0.35 0.03 60 / .16)" />
            </svg>
          )}
          <span
            style={{
              position: 'relative',
              fontFamily: FONT.display,
              fontSize: Math.round(size * (round ? 0.46 : 0.42)),
              fontWeight: 800,
              lineHeight: 1,
              color: P.paperInk,
              marginTop: round ? 0 : -size * 0.1
            }}
          >
            {monogram(citizen.job)}
          </span>
        </>
      )}

      {/* испуг: тёмная виньетка */}
      {scared && !dead && (
        <span
          style={{
            position: 'absolute',
            inset: 0,
            background:
              'radial-gradient(circle at 50% 45%, transparent 35%, oklch(0.3 0.08 300 / .55) 100%)',
            pointerEvents: 'none'
          }}
        />
      )}

      {/* убит: кровавая косая черта поверх лица */}
      {dead && (
        <svg
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', pointerEvents: 'none' }}
          aria-hidden
        >
          <line x1="12" y1="88" x2="88" y2="12" stroke={P.blood} strokeWidth="7" strokeLinecap="square" />
        </svg>
      )}
    </div>
  );
}
