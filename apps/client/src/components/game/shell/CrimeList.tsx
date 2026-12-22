import type { Citizen, Victim } from '@citykiller/shared';
import { DISTRICT_NAMES, KILLS_TO_WIN } from '@citykiller/shared';
import { FONT, P } from '@/design/tokens';
import { GROUP_LABELS, HEIGHT_SHORT, districtName } from '@/lib/labels';
import { Portrait } from '../Portrait';
import { Panel } from './Panel';

/** Жертвы списком: на телефоне заменяет нижний ряд карты с местами преступлений */
export function CrimeList({ citizens, victims }: { citizens: Citizen[]; victims: Victim[] }) {
  return (
    <Panel title={`МЕСТА ПРЕСТУПЛЕНИЙ · ${victims.length} ИЗ ${KILLS_TO_WIN}`} style={{ flexShrink: 0 }}>
      {victims.length === 0 && (
        <p style={{ margin: 0, padding: '11px 13px', fontSize: 13, color: 'oklch(0.62 0.014 80)' }}>
          Пока никого не убили.
        </p>
      )}
      {victims.map((v, i) => {
        const c = citizens.find(x => x.id === v.citizenId);
        if (!c) return null;
        return (
          <div
            key={v.citizenId}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 11,
              padding: '9px 13px',
              borderTop: i > 0 ? '1px solid oklch(0.26 0.014 55)' : 'none'
            }}
          >
            <Portrait citizen={c} size={38} ring={2} dead />
            <div style={{ minWidth: 0 }}>
              <div style={{ fontSize: 14, fontWeight: 600, color: P.ink }}>
                {i + 1}. {c.job}{' '}
                <span style={{ fontWeight: 400, color: 'oklch(0.66 0.014 80)' }}>{GROUP_LABELS[c.group]}</span>
              </div>
              <div style={{ fontFamily: FONT.mono, fontSize: 11, lineHeight: 1.45, color: 'oklch(0.66 0.014 80)' }}>
                {c.sex === 'male' ? '♂' : '♀'} {c.age} · {c.size} · {HEIGHT_SHORT[c.height]} · ночь {v.turnNumber}
                {v.wasScared ? ' · был запуган' : ' · без испуга'}
                <br />
                {DISTRICT_NAMES[v.districtY][v.districtX]} · {districtName(v.districtX, v.districtY)}
              </div>
            </div>
          </div>
        );
      })}
    </Panel>
  );
}
