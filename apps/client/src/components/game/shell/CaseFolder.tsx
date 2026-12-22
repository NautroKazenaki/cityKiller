import type { Citizen, CitizenGroup, CitizenPosition } from '@citykiller/shared';
import { MAX_CITIZENS_PER_DISTRICT } from '@citykiller/shared';
import { FONT, P, RADIUS, SHADOW } from '@/design/tokens';
import { districtTitle } from '@/design/city';
import { Portrait } from '../Portrait';
import { GroupPin } from '../GroupPin';
import { GROUP_LABELS, HEIGHT_SHORT, districtName } from '@/lib/labels';
import { useStage } from '@/hooks/useStage';
import { ActionRow, type ActionSpec } from './ActionRow';
import { leatherBackground } from '@/design/textures';

export interface CitizenState {
  citizen: Citizen;
  position: CitizenPosition;
  /** Житель открыт в досье */
  pinned?: boolean;
  /** Подпись состояния справа в строке жителя */
  state: string;
  tone: 'ok' | 'danger' | 'quiet';
  onClick?: () => void;
}

interface CaseFolderProps {
  district: { x: number; y: number } | null;
  /** Бейджи рядом с названием района */
  badges: Array<{ label: string; tone: 'plain' | 'police' | 'blood'; group?: CitizenGroup }>;
  citizens: CitizenState[];
  actionsTitle: string;
  actions: ActionSpec[];
  children?: React.ReactNode;
}

const STATE_TONES = {
  ok: { bg: 'oklch(0.3 0.06 150)', fg: 'oklch(0.85 0.1 150)', rowBd: 'oklch(0.36 0.05 150)' },
  danger: { bg: 'oklch(0.3 0.06 27)', fg: 'oklch(0.85 0.1 30)', rowBd: 'oklch(0.3 0.015 55)' },
  quiet: { bg: 'oklch(0.28 0.015 55)', fg: 'oklch(0.72 0.014 80)', rowBd: 'oklch(0.3 0.015 55)' }
} as const;

const BADGE_TONES = {
  plain: { bg: 'oklch(0.28 0.015 55)', fg: 'oklch(0.72 0.014 80)' },
  police: { bg: 'oklch(0.3 0.05 250)', fg: 'oklch(0.88 0.05 250)' },
  blood: { bg: 'oklch(0.3 0.06 27)', fg: 'oklch(0.85 0.1 30)' }
} as const;

/**
 * Папка дела: контекст выбранного района и список доступных действий.
 * Ответ на «что я могу сделать прямо сейчас» всегда в одном месте.
 */
export function CaseFolder({
  district,
  badges,
  citizens,
  actionsTitle,
  actions,
  children
}: CaseFolderProps) {
  const { portrait } = useStage();

  const residentsBlock = citizens.length > 0 && (
    <div
      key="residents"
      style={{
        padding: '11px 15px',
        display: 'flex',
        flexDirection: 'column',
        gap: 8,
        borderBottom: '1px solid oklch(0.28 0.015 55)'
      }}
    >
      {citizens.map(c => {
        const tone = STATE_TONES[c.tone];
        return (
          <button
            key={c.citizen.id}
            onClick={c.onClick}
            aria-pressed={c.pinned}
            title="Открыть досье"
            style={{
              width: '100%',
              textAlign: 'left',
              display: 'flex',
              alignItems: 'center',
              gap: 11,
              padding: '8px 10px',
              borderRadius: 4,
              background: c.pinned
                ? 'oklch(0.3 0.04 78 / .45)'
                : c.tone === 'ok'
                  ? 'oklch(0.26 0.02 60 / .45)'
                  : 'transparent',
              border: `1px solid ${c.pinned ? 'oklch(0.5 0.1 76)' : tone.rowBd}`,
              cursor: c.onClick ? 'pointer' : 'default'
            }}
          >
            <Portrait citizen={c.citizen} size={34} scared={c.position.isScared} />
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontSize: 13.5, fontWeight: 600, color: P.ink }}>{c.citizen.job}</div>
              <div
                style={{
                  fontFamily: FONT.mono,
                  fontSize: 11,
                  color: 'oklch(0.62 0.014 80)',
                  marginTop: 2
                }}
              >
                {c.citizen.sex === 'male' ? '♂' : '♀'} {c.citizen.age} · {c.citizen.size} ·{' '}
                {HEIGHT_SHORT[c.citizen.height]} · {GROUP_LABELS[c.citizen.group].toUpperCase()}
              </div>
            </div>
            <span
              style={{
                fontFamily: FONT.mono,
                fontSize: 11,
                letterSpacing: 0,
                padding: '3px 6px',
                borderRadius: 2,
                background: tone.bg,
                color: tone.fg,
                flexShrink: 0
              }}
            >
              {c.state}
            </span>
          </button>
        );
      })}
    </div>
  );

  const actionsBlock = (
    <div key="actions" style={{ padding: portrait ? '10px 12px 12px' : '12px 15px 15px' }}>
      <div
        style={{
          fontFamily: FONT.mono,
          fontSize: 11,
          letterSpacing: '0.13em',
          color: P.gold,
          marginBottom: 9
        }}
      >
        {actionsTitle}
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
        {actions.map(a => (
          <ActionRow key={a.id} action={a} />
        ))}
      </div>
      {children}
    </div>
  );

  return (
    <div
      // смена района — кросс-фейд содержимого панели, 180 мс
      key={district ? `${district.x},${district.y}` : 'none'}
      style={{
        background: leatherBackground(),
        border: '1px solid oklch(0.3 0.015 55)',
        borderRadius: `0 0 ${RADIUS.panel} ${RADIUS.panel}`,
        boxShadow: SHADOW.panel,
        overflow: 'hidden',
        flexShrink: 0,
        animation: 'ck-fade .18s ease-out'
      }}
    >
      {/* заголовок района */}
      <div style={{ padding: portrait ? '9px 12px' : '13px 15px', borderBottom: '1px solid oklch(0.28 0.015 55)' }}>
        <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 10 }}>
          <div style={{ minWidth: 0 }}>
            <div
              style={{
                fontFamily: FONT.mono,
                fontSize: 11,
                letterSpacing: '0.11em',
                color: 'oklch(0.6 0.014 80)'
              }}
            >
              {district ? `РАЙОН ${districtName(district.x, district.y)} · ВЫБРАН` : 'РАЙОН НЕ ВЫБРАН'}
            </div>
            <h3
              style={{
                margin: portrait ? '3px 0 0' : '5px 0 0',
                fontFamily: FONT.display,
                fontSize: portrait ? 25 : 32,
                fontWeight: 700,
                textTransform: 'uppercase',
                lineHeight: 1,
                color: P.ink
              }}
            >
              {district ? districtTitle(district.x, district.y) : 'Нажмите на карту'}
            </h3>
          </div>
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'flex-end',
              gap: 4,
              flexShrink: 0
            }}
          >
            {badges.map(b => {
              const tone = BADGE_TONES[b.tone];
              return (
                <span
                  key={b.label}
                  style={{
                    fontFamily: FONT.mono,
                    fontSize: 11,
                    letterSpacing: '0.01em',
                    padding: '3px 7px',
                    borderRadius: 2,
                    background: tone.bg,
                    color: tone.fg,
                    whiteSpace: 'nowrap',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 5
                  }}
                >
                  {b.group && <GroupPin group={b.group} size={15} style={{ margin: '-3px 0' }} />}
                  {b.label}
                </span>
              );
            })}
          </div>
        </div>
      </div>

      {/* на узком экране действия важнее: жителей и так видно на карте */}
      {portrait ? [actionsBlock, residentsBlock] : [residentsBlock, actionsBlock]}
    </div>
  );
}

export function occupancyBadge(count: number): { label: string; tone: 'plain' } {
  return { label: `ЖИТЕЛЕЙ ${count}/${MAX_CITIZENS_PER_DISTRICT}`, tone: 'plain' };
}
