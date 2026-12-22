import { createContext, useContext, useLayoutEffect, useState, type RefObject } from 'react';
import { createPortal } from 'react-dom';
import type { Citizen } from '@citykiller/shared';
import { FONT, P } from '@/design/tokens';
import { groupRing } from '@/design/city';
import { GROUP_LABELS } from '@/lib/labels';
import { GroupPin } from './GroupPin';
import { useStage } from '@/hooks/useStage';
import { toStagePoint } from './shell/Stage';
import { Portrait } from './Portrait';

export type IntelTone = 'plain' | 'good' | 'bad' | 'police' | 'blood' | 'gold' | 'violet';

export interface CitizenIntel {
  /** Короткие бейджи: «ЗАПУГАН», «ЖЕТОН», «ЭТО ВЫ», «ИСКЛЮЧЁН» */
  badges: Array<{ label: string; tone: IntelTone }>;
  /** Что известно: ответы на допросах, честные ответы по жетону, подсказки роли */
  notes: Array<{ text: string; tone?: IntelTone }>;
}

type IntelFn = (citizenId: number) => CitizenIntel | null;

const IntelContext = createContext<IntelFn>(() => null);

/** Экран роли сообщает, что он знает о каждом жителе: карточка по наведению берёт отсюда */
export const CitizenIntelProvider = IntelContext.Provider;

export function useCitizenIntel(): IntelFn {
  return useContext(IntelContext);
}

export const TONE_COLORS: Record<IntelTone, { bg: string; fg: string }> = {
  plain: { bg: 'oklch(0.85 0.02 80)', fg: 'oklch(0.35 0.03 60)' },
  good: { bg: 'oklch(0.86 0.06 150)', fg: 'oklch(0.32 0.09 150)' },
  bad: { bg: 'oklch(0.86 0.05 30)', fg: 'oklch(0.4 0.12 28)' },
  police: { bg: 'oklch(0.86 0.04 250)', fg: 'oklch(0.36 0.1 252)' },
  blood: { bg: 'oklch(0.5 0.15 27)', fg: 'oklch(0.97 0.01 80)' },
  gold: { bg: 'oklch(0.86 0.08 82)', fg: 'oklch(0.38 0.08 70)' },
  violet: { bg: 'oklch(0.86 0.05 300)', fg: 'oklch(0.38 0.1 300)' }
};

export const SEX_LABEL = { male: 'мужской', female: 'женский' } as const;
export const SIZE_LABEL = { S: 'худое', M: 'среднее', L: 'крупное' } as const;
export const HEIGHT_LABEL = { small: 'низкий', medium: 'средний', large: 'высокий' } as const;

const CARD_W = 280;

/**
 * Карточка жителя по наведению — бумажная учётная карточка вместо системной подсказки.
 * Рисуется в слое сцены (портал), поэтому её не обрезает край карты.
 */
export function CitizenHoverCard({
  citizen,
  anchor,
  scared,
  dead
}: {
  citizen: Citizen;
  anchor: RefObject<HTMLElement | null>;
  scared?: boolean;
  dead?: boolean;
}) {
  const intel = useCitizenIntel()(citizen.id);
  const [pos, setPos] = useState<{ x: number; y: number; below: boolean } | null>(null);
  const { width } = useStage();
  const host = typeof document !== 'undefined' ? document.getElementById('ck-stage') : null;

  useLayoutEffect(() => {
    const el = anchor.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const top = toStagePoint(r.left + r.width / 2, r.top);
    const bottom = toStagePoint(r.left, r.bottom);
    // наверху карты места мало — тогда карточка под жетоном
    const below = top.y < 250;
    const edge = CARD_W / 2 + 8;
    setPos({ x: Math.min(Math.max(top.x, edge), width - edge), y: below ? bottom.y + 10 : top.y - 12, below });
  }, [anchor, width]);

  if (!host || !pos) return null;

  const traits: Array<[string, string]> = [
    ['ПОЛ', SEX_LABEL[citizen.sex]],
    ['ВОЗРАСТ', `${citizen.age} лет`],
    ['ТЕЛОСЛОЖЕНИЕ', `${citizen.size} · ${SIZE_LABEL[citizen.size]}`],
    ['РОСТ', HEIGHT_LABEL[citizen.height]]
  ];
  const badges = [
    ...(dead ? [{ label: 'УБИТ', tone: 'blood' as const }] : []),
    ...(scared && !dead ? [{ label: 'ЗАПУГАН', tone: 'violet' as const }] : []),
    ...(intel?.badges ?? [])
  ];

  return createPortal(
    <div
      style={{
        position: 'absolute',
        left: pos.x,
        top: pos.y,
        transform: pos.below ? 'translateX(-50%)' : 'translate(-50%, -100%)',
        zIndex: 80,
        width: CARD_W,
        pointerEvents: 'none',
        background: P.paper,
        color: P.paperInk,
        borderRadius: 2,
        boxShadow: '0 2px 0 rgba(0,0,0,.28), 0 14px 28px -10px rgba(0,0,0,.85)',
        borderTop: `4px solid ${groupRing(citizen.group)}`,
        animation: 'ck-appear .14s ease-out',
        fontFamily: FONT.sans
      }}
    >
      <div style={{ display: 'flex', gap: 11, padding: '10px 11px 9px' }}>
        <Portrait citizen={citizen} size={58} shape="photo" ring={0} dead={dead} scared={scared} />
        <div style={{ minWidth: 0, flex: 1 }}>
          <div
            style={{
              fontFamily: FONT.display,
              fontSize: 21,
              fontWeight: 700,
              lineHeight: 1,
              textTransform: 'uppercase'
            }}
          >
            {citizen.job}
          </div>
          <div
            style={{
              marginTop: 3,
              fontFamily: FONT.mono,
              fontSize: 11,
              letterSpacing: '0.02em',
              color: groupRing(citizen.group),
              fontWeight: 600,
              display: 'flex',
              alignItems: 'center',
              gap: 5
            }}
          >
            <GroupPin group={citizen.group} size={15} style={{ margin: '-2px 0' }} />
            {GROUP_LABELS[citizen.group].toUpperCase()}
          </div>
          <div
            style={{
              marginTop: 6,
              display: 'grid',
              gridTemplateColumns: 'auto 1fr',
              columnGap: 7,
              rowGap: 1,
              fontSize: 11.5,
              lineHeight: 1.35
            }}
          >
            {traits.map(([k, v]) => (
              <div key={k} style={{ display: 'contents' }}>
                <span style={{ fontFamily: FONT.mono, fontSize: 11, letterSpacing: 0, color: 'oklch(0.5 0.03 60)', paddingTop: 1.5 }}>
                  {k}
                </span>
                <span>{v}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {(badges.length > 0 || (intel?.notes.length ?? 0) > 0) && (
        <div
          style={{
            borderTop: '1px dashed oklch(0.6 0.03 60 / .6)',
            padding: '7px 11px 9px',
            display: 'flex',
            flexDirection: 'column',
            gap: 5
          }}
        >
          {badges.length > 0 && (
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
              {badges.map(b => (
                <span
                  key={b.label}
                  style={{
                    fontFamily: FONT.mono,
                    fontSize: 11,
                    letterSpacing: 0,
                    padding: '2px 6px',
                    borderRadius: 2,
                    background: TONE_COLORS[b.tone].bg,
                    color: TONE_COLORS[b.tone].fg
                  }}
                >
                  {b.label}
                </span>
              ))}
            </div>
          )}
          {intel?.notes.slice(0, 4).map((n, i) => (
            <div
              key={i}
              style={{
                fontFamily: FONT.mono,
                fontSize: 11,
                lineHeight: 1.4,
                color: n.tone ? TONE_COLORS[n.tone].fg : 'oklch(0.35 0.03 60)'
              }}
            >
              {n.text}
            </div>
          ))}
          {(intel?.notes.length ?? 0) > 4 && (
            <div style={{ fontFamily: FONT.mono, fontSize: 11, color: 'oklch(0.5 0.03 60)' }}>
              …и ещё {(intel?.notes.length ?? 0) - 4} в журнале
            </div>
          )}
        </div>
      )}
    </div>,
    host
  );
}
