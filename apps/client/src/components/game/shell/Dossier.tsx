import type { Citizen, CitizenPosition, Victim } from '@citykiller/shared';
import { FONT, P } from '@/design/tokens';
import { districtTitle, groupRing } from '@/design/city';
import { GROUP_LABELS, districtName } from '@/lib/labels';
import { Portrait } from '../Portrait';
import {
  HEIGHT_LABEL,
  SEX_LABEL,
  SIZE_LABEL,
  TONE_COLORS,
  useCitizenIntel
} from '../CitizenIntel';
import { paperGrain } from '@/design/textures';
import { crimePhoto } from '@/design/crime';
import { PROPS } from '@/design/propsArt';

interface DossierProps {
  /** Житель, открытый кликом по жетону или строке папки */
  pinned: Citizen | null;
  pinnedPosition: CitizenPosition | undefined;
  onClose: () => void;
  citizens: Citizen[];
  victims: Victim[];
}

const cardStyle: React.CSSProperties = {
  position: 'relative',
  flexShrink: 0,
  background: P.paper,
  color: P.paperInk,
  borderRadius: 2,
  boxShadow: '0 2px 0 rgba(0,0,0,.28), 0 7px 13px -5px rgba(0,0,0,.5)',
  animation: 'ck-fade .18s ease-out',
  overflow: 'hidden'
};

const eyebrow: React.CSSProperties = {
  fontFamily: FONT.mono,
  fontSize: 9.5,
  letterSpacing: '0.22em',
  color: 'oklch(0.48 0.03 60)'
};

/** Зерно бумаги — то же, что у игрового листа */
function Grain() {
  return (
    <div
      aria-hidden
      style={{
        position: 'absolute',
        inset: 0,
        pointerEvents: 'none',
        ...paperGrain()
      }}
    />
  );
}

/**
 * Досье под папкой дела. Раньше нижние две трети правой колонки пустовали —
 * теперь там бумажная карточка: открытый житель со всем, что о нём известно,
 * а пока никто не открыт — дело о последнем убийстве.
 */
export function Dossier({ pinned, pinnedPosition, onClose, citizens, victims }: DossierProps) {
  const intelFor = useCitizenIntel();

  if (pinned) {
    const intel = intelFor(pinned.id);
    const dead = !!pinnedPosition?.isDead;
    const scared = !!pinnedPosition?.isScared;
    const badges = [
      ...(dead ? [{ label: 'УБИТ', tone: 'blood' as const }] : []),
      ...(scared && !dead ? [{ label: 'ЗАПУГАН · МОЛЧИТ', tone: 'violet' as const }] : []),
      ...(intel?.badges ?? [])
    ];
    const traits: Array<[string, string]> = [
      ['ПОЛ', SEX_LABEL[pinned.sex]],
      ['ВОЗРАСТ', `${pinned.age} лет`],
      ['ТЕЛОСЛОЖЕНИЕ', `${pinned.size} · ${SIZE_LABEL[pinned.size]}`],
      ['РОСТ', HEIGHT_LABEL[pinned.height]]
    ];

    return (
      <div key={pinned.id} style={{ ...cardStyle, borderTop: `4px solid ${groupRing(pinned.group)}` }}>
        <Grain />
        <div style={{ position: 'relative', padding: '11px 14px 13px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={eyebrow}>
              ДОСЬЕ
              {pinnedPosition && !dead
                ? ` · ${districtTitle(pinnedPosition.districtX, pinnedPosition.districtY)} · ${districtName(pinnedPosition.districtX, pinnedPosition.districtY)}`
                : ''}
            </span>
            <button
              onClick={onClose}
              title="Закрыть досье"
              style={{
                width: 22,
                height: 22,
                border: 'none',
                background: 'transparent',
                color: 'oklch(0.45 0.03 60)',
                cursor: 'pointer',
                fontSize: 16,
                lineHeight: 1
              }}
            >
              ×
            </button>
          </div>

          <div style={{ display: 'flex', gap: 14, marginTop: 8 }}>
            <div style={{ transform: 'rotate(-1.5deg)', boxShadow: '0 2px 0 rgba(0,0,0,.2), 0 6px 10px -4px rgba(0,0,0,.4)' }}>
              <Portrait
                citizen={pinned}
                size={104}
                shape="photo"
                ring={0}
                dead={dead}
                scared={scared}
                style={{ border: '5px solid oklch(0.97 0.01 85)' }}
              />
            </div>
            <div style={{ minWidth: 0, flex: 1 }}>
              <div
                style={{
                  fontFamily: FONT.display,
                  fontSize: 30,
                  fontWeight: 700,
                  lineHeight: 0.95,
                  textTransform: 'uppercase'
                }}
              >
                {pinned.job}
              </div>
              <div
                style={{
                  marginTop: 4,
                  fontFamily: FONT.mono,
                  fontSize: 10,
                  letterSpacing: '0.14em',
                  fontWeight: 600,
                  color: groupRing(pinned.group)
                }}
              >
                {GROUP_LABELS[pinned.group].toUpperCase()}
              </div>
              <div
                style={{
                  marginTop: 9,
                  display: 'grid',
                  gridTemplateColumns: 'auto 1fr',
                  columnGap: 10,
                  rowGap: 2,
                  fontSize: 13
                }}
              >
                {traits.map(([k, v]) => (
                  <div key={k} style={{ display: 'contents' }}>
                    <span style={{ ...eyebrow, fontSize: 9, letterSpacing: '0.1em', paddingTop: 3 }}>{k}</span>
                    <span>{v}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {badges.length > 0 && (
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5, marginTop: 11 }}>
              {badges.map(b => (
                <span
                  key={b.label}
                  style={{
                    fontFamily: FONT.mono,
                    fontSize: 9.5,
                    letterSpacing: '0.12em',
                    padding: '3px 7px',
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

          <div style={{ marginTop: 11, borderTop: '1px dashed oklch(0.6 0.03 60 / .6)', paddingTop: 9 }}>
            <div style={eyebrow}>ПОКАЗАНИЯ</div>
            {intel && intel.notes.length > 0 ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 4, marginTop: 6 }}>
                {intel.notes.map((n, i) => (
                  <div
                    key={i}
                    style={{
                      fontFamily: FONT.mono,
                      fontSize: 11,
                      lineHeight: 1.45,
                      color: n.tone ? TONE_COLORS[n.tone].fg : 'oklch(0.32 0.03 60)'
                    }}
                  >
                    {n.text}
                  </div>
                ))}
              </div>
            ) : (
              <div style={{ marginTop: 5, fontSize: 12.5, fontStyle: 'italic', color: 'oklch(0.48 0.03 60)' }}>
                {dead ? 'Показаний не давал.' : 'Пока не допрашивали.'}
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  // никто не открыт: дело о последнем убийстве
  const last = victims[victims.length - 1];
  if (!last) {
    return (
      <div
        style={{
          flexShrink: 0,
          padding: '12px 14px',
          borderRadius: 4,
          border: '1px dashed oklch(0.34 0.015 55)',
          fontFamily: FONT.mono,
          fontSize: 10.5,
          letterSpacing: '0.08em',
          lineHeight: 1.55,
          color: 'oklch(0.58 0.014 80)'
        }}
      >
        ДОСЬЕ ПУСТО. Кликните жетон жителя на карте или строку в папке района — здесь откроется
        учётная карточка со всем, что о нём известно.
      </div>
    );
  }
  const victim = citizens.find(c => c.id === last.citizenId);
  if (!victim) return null;
  const scene = crimePhoto(victims, last);

  return (
    <div key={`victim-${last.citizenId}`} style={{ ...cardStyle, borderTop: `4px solid ${P.blood}` }}>
      <Grain />
      {scene && (
        // снимок с места преступления вклеен в дело: белое поле, два куска старого скотча
        <div style={{ position: 'relative', padding: '14px 16px 2px' }}>
          <img
            src={scene}
            alt=""
            draggable={false}
            style={{
              display: 'block',
              width: '100%',
              height: 112,
              objectFit: 'cover',
              boxSizing: 'border-box',
              border: '5px solid oklch(0.97 0.01 85)',
              boxShadow: '0 4px 10px -4px rgba(0,0,0,.45)',
              transform: 'rotate(-0.8deg)',
              filter: 'sepia(.15) contrast(1.05)'
            }}
          />
          {PROPS.tape &&
            [
              { left: 2, rot: -32 },
              { right: 2, rot: 30 }
            ].map(({ rot, ...side }, k) => (
              <img
                key={k}
                src={PROPS.tape}
                alt=""
                aria-hidden
                draggable={false}
                style={{
                  position: 'absolute',
                  top: 10,
                  ...side,
                  width: 54,
                  height: 15,
                  objectFit: 'fill',
                  opacity: 0.85,
                  transform: `rotate(${rot}deg)`
                }}
              />
            ))}
        </div>
      )}
      <div style={{ position: 'relative', padding: '11px 14px 13px' }}>
        <div style={{ ...eyebrow, color: 'oklch(0.45 0.12 28)' }}>
          ПОСЛЕДНЕЕ ПРЕСТУПЛЕНИЕ · ХОД {last.turnNumber}
        </div>
        <div style={{ display: 'flex', gap: 13, marginTop: 9, alignItems: 'center' }}>
          <Portrait citizen={victim} size={62} shape="photo" ring={0} dead style={{ border: '4px solid oklch(0.97 0.01 85)' }} />
          <div style={{ minWidth: 0 }}>
            <div style={{ fontFamily: FONT.display, fontSize: 25, fontWeight: 700, lineHeight: 1, textTransform: 'uppercase' }}>
              {victim.job}
            </div>
            <div style={{ marginTop: 4, fontSize: 12.5, lineHeight: 1.45 }}>
              {districtTitle(last.districtX, last.districtY)} · {districtName(last.districtX, last.districtY)}
              <br />
              {GROUP_LABELS[victim.group]} · {last.wasScared ? 'был запуган' : 'не был запуган'}
            </div>
          </div>
        </div>
        {victims.length > 1 && (
          <div style={{ marginTop: 11, borderTop: '1px dashed oklch(0.6 0.03 60 / .6)', paddingTop: 9 }}>
            <div style={eyebrow}>ВСЕ ЖЕРТВЫ · {victims.length}</div>
            <div style={{ display: 'flex', gap: 7, marginTop: 7 }}>
              {victims.map(v => {
                const c = citizens.find(x => x.id === v.citizenId);
                return c ? (
                  <div key={v.citizenId} title={`${c.job} · ход ${v.turnNumber}`}>
                    <Portrait citizen={c} size={34} dead />
                  </div>
                ) : null;
              })}
            </div>
          </div>
        )}
        <div style={{ marginTop: 10, fontFamily: FONT.mono, fontSize: 9.5, letterSpacing: '0.08em', color: 'oklch(0.5 0.03 60)' }}>
          КЛИК ПО ЖЕТОНУ НА КАРТЕ — ДОСЬЕ ЖИТЕЛЯ
        </div>
      </div>
    </div>
  );
}
