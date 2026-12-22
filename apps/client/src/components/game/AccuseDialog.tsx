import { useState } from 'react';
import type {
  Citizen,
  CitizenPosition,
  PoliceToken,
  PoliceTokenAnswer,
  Victim
} from '@citykiller/shared';
import { MOTIVE_DESCRIPTORS } from '@citykiller/shared';
import { FONT, P, RADIUS, SHADOW } from '@/design/tokens';
import { GROUP_CHIT, groupRing } from '@/design/city';
import { Portrait } from './Portrait';
import { GROUP_LABELS, HEIGHT_SHORT, districtName } from '@/lib/labels';
import { leatherBackground } from '@/design/textures';
import { motiveArt } from '@/design/motiveArt';
import { useDialog } from '@/hooks/useDialog';
import { useStage } from '@/hooks/useStage';

interface AccuseDialogProps {
  open: boolean;
  forced: boolean;
  citizens: Citizen[];
  /** Положение жителей — чтобы видеть, кто запуган */
  positions: CitizenPosition[];
  policeTokens: PoliceToken[];
  policeAnswers: PoliceTokenAnswer[];
  /** Подозреваемые по журналу и своему фильтру — остальные приглушены */
  suspectIds: Set<number>;
  /** Жетоны слежки срабатывают и после пятого убийства — прямо отсюда */
  onPoliceQuestion: (citizenId: number) => void;
  /** Все жители партии, включая мёртвых — по ним подписываются жертвы */
  allCitizens: Citizen[];
  /** Жертвы по порядку: главная улика против мотива */
  victims: Victim[];
  /** id 6 мотивов-кандидатов, среди которых один настоящий */
  motiveOptions: string[];
  /** Мотивы, которые детектив вычеркнул по ходу партии */
  crossedMotives: string[];
  /** Журнал допросов — под рукой, чтобы не вспоминать ответы по памяти */
  journal: React.ReactNode;
  onSubmit: (job: string, motiveId: string) => void;
  onClose: () => void;
}

/**
 * Обвинение. Модалка оправдана: назвать убийцу можно один раз, ошибка в любом
 * из двух пунктов — поражение.
 */
export function AccuseDialog({
  open,
  forced,
  citizens,
  positions,
  policeTokens,
  policeAnswers,
  suspectIds,
  onPoliceQuestion,
  allCitizens,
  victims,
  motiveOptions,
  crossedMotives,
  journal,
  onSubmit,
  onClose
}: AccuseDialogProps) {
  const [job, setJob] = useState<string | null>(null);
  const [motiveId, setMotiveId] = useState<string | null>(null);
  const [journalOpen, setJournalOpen] = useState(false);
  const { compact, portrait } = useStage();
  const box = useDialog<HTMLDivElement>(open, onClose);
  // на узком экране двум колонкам не разойтись: журнал открывается вместо списка
  const narrow = compact && portrait;

  if (!open) return null;
  const motives = MOTIVE_DESCRIPTORS.filter(m => motiveOptions.includes(m.id));
  const ready = !!job && !!motiveId;
  const posOf = (id: number) => positions.find(p => p.citizenId === id);
  const liveTokens = policeTokens.filter(t => posOf(t.citizenId) && !posOf(t.citizenId)!.isDead);
  const jobOf = (id: number) => allCitizens.find(c => c.id === id)?.job ?? `#${id}`;
  const suspectsAlive = citizens.filter(c => suspectIds.has(c.id)).length;

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 65,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: compact ? 6 : 24,
        background: 'oklch(0.12 0.01 55 / .82)',
        backdropFilter: 'blur(2px)'
      }}
      onClick={forced ? undefined : onClose}
    >
      <div
        ref={box}
        role="dialog"
        aria-modal
        aria-label="Обвинение"
        tabIndex={-1}
        onClick={e => e.stopPropagation()}
        style={{
          width: journalOpen ? 1320 : 900,
          maxWidth: '100%',
          transition: 'width .2s ease',
          maxHeight: `calc(var(--stage-h, 100vh) - ${compact ? 12 : 48}px)`,
          display: 'flex',
          flexDirection: 'column',
          background: leatherBackground(),
          border: '1px solid oklch(0.45 0.1 27)',
          borderRadius: RADIUS.panel,
          boxShadow: SHADOW.panel,
          overflow: 'hidden'
        }}
      >
        <div
          style={{
            padding: '12px 16px',
            borderBottom: '1px solid oklch(0.38 0.07 27)',
            background: 'oklch(0.24 0.035 27)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexShrink: 0
          }}
        >
          <span
            style={{
              fontFamily: FONT.mono,
              fontSize: 11,
              letterSpacing: '0.18em',
              color: 'oklch(0.82 0.1 30)'
            }}
          >
            ОБВИНЕНИЕ · ОДНА ПОПЫТКА
          </span>
          {forced && (
            <span
              style={{
                fontFamily: FONT.mono,
                fontSize: 11,
                letterSpacing: '0.04em',
                padding: '3px 7px',
                borderRadius: 2,
                background: P.blood,
                color: 'oklch(0.97 0.03 30)'
              }}
            >
              ПЯТОЕ УБИЙСТВО
            </span>
          )}
        </div>

        {/* на телефоне каждая строка на счету: суть уже в заголовке «одна попытка» */}
        {!compact && (
        <div style={{ padding: '16px 18px 0', flexShrink: 0 }}>
          <p style={{ margin: 0, fontSize: 13, lineHeight: 1.55, color: 'oklch(0.78 0.03 30)' }}>
            {forced
              ? 'Дело дошло до пятой жертвы. Назовите профессию убийцы и его мотив — ошибка в любом из пунктов означает поражение.'
              : 'Назовите профессию убийцы и его мотив. Ошибка в любом из пунктов означает поражение.'}
          </p>
        </div>
        )}

        <div style={{ flex: 1, minHeight: 0, display: 'flex', overflow: 'hidden' }}>
        <div
          style={{
            flex: 1,
            minWidth: 0,
            overflowY: 'auto',
            padding: compact ? 12 : 18,
            display: narrow && journalOpen ? 'none' : 'block'
          }}
        >
          <Label text={`ЖЕРТВЫ · ${victims.length}`} />
          <div style={{ display: 'flex', gap: 6, marginBottom: 18, flexWrap: 'wrap' }}>
            {victims.map((v, i) => {
              const c = allCitizens.find(x => x.id === v.citizenId);
              if (!c) return null;
              return (
                <div
                  key={v.citizenId}
                  style={{
                    flex: '1 1 150px',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 8,
                    padding: '7px 9px',
                    borderRadius: 4,
                    border: '1px solid oklch(0.34 0.05 27)',
                    background: 'oklch(0.24 0.025 27)'
                  }}
                >
                  <span style={{ position: 'relative', flexShrink: 0 }}>
                    <Portrait citizen={c} size={36} ring={2} dead />
                    {/* порядковый номер жертвы — на углу фото */}
                    <span
                      style={{
                        position: 'absolute',
                        right: -4,
                        bottom: -3,
                        width: 17,
                        height: 17,
                        borderRadius: 9999,
                        background: P.blood,
                        border: '1.5px solid oklch(0.24 0.025 27)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontFamily: FONT.mono,
                        fontSize: 11,
                        fontWeight: 600,
                        color: 'oklch(0.97 0.03 30)'
                      }}
                    >
                      {i + 1}
                    </span>
                  </span>
                  <span style={{ minWidth: 0 }}>
                    <span
                      style={{
                        display: 'block',
                        fontSize: 12.5,
                        fontWeight: 600,
                        color: 'oklch(0.9 0.04 30)',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap'
                      }}
                    >
                      {c.job}
                    </span>
                    <span
                      style={{
                        display: 'block',
                        fontFamily: FONT.mono,
                        fontSize: 11,
                        color: 'oklch(0.68 0.03 40)',
                        marginTop: 1
                      }}
                    >
                      {GROUP_LABELS[c.group]} · {districtName(v.districtX, v.districtY)} · ХОД{' '}
                      {v.turnNumber}
                      {v.wasScared && (
                        <span style={{ color: 'oklch(0.78 0.1 300)' }}> · БЫЛ ЗАПУГАН</span>
                      )}
                    </span>
                  </span>
                </div>
              );
            })}
            {victims.length === 0 && (
              <p style={{ margin: 0, fontSize: 12.5, color: 'oklch(0.6 0.014 80)' }}>
                Убийств пока не было.
              </p>
            )}
          </div>

          {/* после пятого убийства партия ещё идёт: жетоны слежки срабатывают до приговора */}
          {(liveTokens.length > 0 || policeAnswers.length > 0) && (
            <>
              <Label text="ЖЕТОНЫ СЛЕЖКИ · ЧЕСТНЫЙ ОТВЕТ ДО ОБВИНЕНИЯ" />
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6, marginBottom: 18 }}>
                {liveTokens.map(t => (
                  <div
                    key={t.citizenId}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 10,
                      padding: '7px 9px',
                      borderRadius: 4,
                      border: '1px solid oklch(0.4 0.06 250)',
                      background: 'oklch(0.25 0.03 250 / .5)'
                    }}
                  >
                    <span style={{ flex: 1, fontSize: 12.5, fontWeight: 600, color: 'oklch(0.9 0.03 250)' }}>
                      {jobOf(t.citizenId)}
                    </span>
                    <button
                      onClick={() => onPoliceQuestion(t.citizenId)}
                      style={{
                        height: 28,
                        padding: '0 10px',
                        borderRadius: 3,
                        border: '1px solid oklch(0.5 0.08 250)',
                        background: 'oklch(0.32 0.06 250)',
                        color: 'oklch(0.94 0.04 250)',
                        fontFamily: FONT.mono,
                        fontSize: 11,
                        letterSpacing: '0.04em',
                        cursor: 'pointer'
                      }}
                    >
                      СПРОСИТЬ: МОЖЕШЬ УБИТЬ ЕГО СЕЙЧАС?
                    </button>
                  </div>
                ))}
                {[...policeAnswers].reverse().map((a, i) => (
                  <div
                    key={`${a.citizenId}-${i}`}
                    style={{ display: 'flex', gap: 8, alignItems: 'baseline', fontSize: 12, color: 'oklch(0.8 0.012 80)' }}
                  >
                    <span
                      style={{
                        fontFamily: FONT.mono,
                        fontSize: 11,
                        letterSpacing: 0,
                        padding: '2px 6px',
                        borderRadius: 2,
                        flexShrink: 0,
                        background: a.canKill ? 'oklch(0.3 0.06 27)' : 'oklch(0.26 0.04 250 / .7)',
                        color: a.canKill ? 'oklch(0.85 0.1 30)' : 'oklch(0.88 0.05 250)'
                      }}
                    >
                      {a.canKill ? 'МОГ' : 'НЕ МОГ'}
                    </span>
                    Убийца {a.canKill ? 'мог' : 'не мог'} убить жителя {jobOf(a.citizenId)} · ход {a.turnNumber}
                  </div>
                ))}
              </div>
            </>
          )}

          <Label
            text={`КТО УБИЙЦА · ${suspectsAlive} ПОД ПОДОЗРЕНИЕМ ПО ЖУРНАЛУ, ОСТАЛЬНЫЕ ПРИГЛУШЕНЫ`}
          />
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: `repeat(${narrow ? 2 : 3}, minmax(0, 1fr))`,
              gap: 6,
              marginBottom: 18
            }}
          >
            {citizens.map(c => {
              const on = job === c.job;
              const scared = !!posOf(c.id)?.isScared;
              const token = policeTokens.some(t => t.citizenId === c.id);
              const suspect = suspectIds.has(c.id);
              return (
                <button
                  key={c.id}
                  aria-pressed={on}
                  onClick={() => setJob(c.job)}
                  style={{
                    display: 'flex',
                    alignItems: 'flex-start',
                    gap: 10,
                    padding: '8px 9px',
                    borderRadius: 4,
                    border: `1px solid ${on ? 'oklch(0.5 0.12 27)' : 'oklch(0.33 0.015 55)'}`,
                    background: on ? 'oklch(0.3 0.06 27)' : 'oklch(0.26 0.014 55)',
                    cursor: 'pointer',
                    textAlign: 'left',
                    opacity: on || suspect ? 1 : 0.5
                  }}
                >
                  <Portrait
                    citizen={c}
                    size={compact ? 34 : 44}
                    ring={on ? 3 : 2}
                    scared={scared}
                    style={on ? { boxShadow: '0 0 0 2px oklch(0.6 0.16 27)' } : undefined}
                  />
                  <span style={{ minWidth: 0, flex: 1 }}>
                    <span
                      style={{
                        display: 'block',
                        fontSize: 12.5,
                        fontWeight: on ? 600 : 500,
                        color: on ? 'oklch(0.93 0.05 30)' : 'oklch(0.85 0.012 80)',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap'
                      }}
                    >
                      {c.job}
                    </span>
                    <span
                      style={{
                        display: 'block',
                        fontFamily: FONT.mono,
                        fontSize: 11,
                        color: 'oklch(0.68 0.014 80)',
                        marginTop: 2
                      }}
                    >
                      {c.sex === 'male' ? '♂' : '♀'} {c.age} · {c.size} · {HEIGHT_SHORT[c.height]}
                    </span>
                    <span style={{ display: 'flex', flexWrap: 'wrap', gap: 4, marginTop: 4 }}>
                      <Tag
                        text={GROUP_CHIT[c.group]}
                        fg="oklch(0.8 0.012 80)"
                        bd="oklch(0.38 0.015 55)"
                        dot={groupRing(c.group)}
                      />
                      {scared && <Tag text="ЗАПУГАН" fg="oklch(0.84 0.1 300)" bd="oklch(0.5 0.12 300)" />}
                      {token && <Tag text="ЖЕТОН" fg="oklch(0.88 0.05 250)" bd="oklch(0.48 0.08 250)" />}
                    </span>
                  </span>
                </button>
              );
            })}
          </div>

          <Label text={`КАКОВ МОТИВ · ОДИН ИЗ ${motives.length} НАСТОЯЩИЙ`} />
          <div style={{ display: 'grid', gridTemplateColumns: `repeat(${narrow ? 1 : 2}, minmax(0, 1fr))`, gap: 6 }}>
            {motives.map(m => {
              const on = motiveId === m.id;
              const crossed = crossedMotives.includes(m.id) && !on;
              const art = motiveArt(m.id);
              return (
                <button
                  key={m.id}
                  aria-pressed={on}
                  onClick={() => setMotiveId(m.id)}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 11,
                    padding: art ? '8px 10px 8px 8px' : '10px 12px',
                    borderRadius: 4,
                    border: `1px solid ${on ? 'oklch(0.5 0.12 27)' : 'oklch(0.33 0.015 55)'}`,
                    background: on ? 'oklch(0.3 0.06 27)' : 'oklch(0.26 0.014 55)',
                    cursor: 'pointer',
                    textAlign: 'left',
                    opacity: crossed ? 0.4 : 1
                  }}
                >
                  {art && (
                    <span
                      aria-hidden
                      style={{
                        width: 54,
                        height: 72,
                        flexShrink: 0,
                        borderRadius: 2,
                        background: `url(${art}) center / cover no-repeat`,
                        border: `1px solid ${on ? 'oklch(0.58 0.14 27)' : 'oklch(0.4 0.02 60)'}`,
                        filter: crossed ? 'grayscale(1)' : on ? 'none' : 'saturate(.8)'
                      }}
                    />
                  )}
                  <div style={{ minWidth: 0 }}>
                  <div
                    style={{
                      textDecoration: crossed ? 'line-through' : 'none',
                      fontFamily: FONT.display,
                      fontSize: 20,
                      fontWeight: 700,
                      textTransform: 'uppercase',
                      lineHeight: 1,
                      color: on ? 'oklch(0.9 0.09 30)' : 'oklch(0.88 0.012 80)'
                    }}
                  >
                    {m.title}
                  </div>
                  <div
                    style={{
                      fontSize: 11.5,
                      lineHeight: 1.4,
                      marginTop: 4,
                      color: on ? 'oklch(0.8 0.04 30)' : 'oklch(0.64 0.014 80)'
                    }}
                  >
                    {m.description}
                  </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {journalOpen && (
          <div
            style={{
              width: narrow ? '100%' : compact ? 340 : 460,
              flexShrink: 0,
              borderLeft: narrow ? 'none' : '1px solid oklch(0.3 0.015 55)',
              overflowY: 'auto',
              padding: compact ? 12 : 18,
              background: 'oklch(0.2 0.012 55)'
            }}
          >
            <Label text="ЖУРНАЛ ДОПРОСОВ" />
            {journal}
          </div>
        )}
        </div>

        <div
          style={{
            padding: compact ? 10 : 18,
            borderTop: '1px solid oklch(0.28 0.015 55)',
            display: 'flex',
            flexWrap: narrow ? 'wrap' : 'nowrap',
            gap: 9,
            flexShrink: 0
          }}
        >
          <button
            onClick={() => setJournalOpen(v => !v)}
            aria-expanded={journalOpen}
            style={{
              flex: narrow ? 1 : undefined,
              width: compact ? 130 : 170,
              height: compact ? 42 : 50,
              borderRadius: 4,
              border: `1px solid ${journalOpen ? 'oklch(0.5 0.1 76)' : 'oklch(0.36 0.015 55)'}`,
              background: journalOpen ? 'oklch(0.3 0.05 78)' : 'transparent',
              color: journalOpen ? 'oklch(0.92 0.05 82)' : 'oklch(0.72 0.014 80)',
              fontFamily: FONT.mono,
              fontSize: 11,
              letterSpacing: '0.12em',
              cursor: 'pointer'
            }}
          >
            {journalOpen ? 'СКРЫТЬ ЖУРНАЛ' : 'ЖУРНАЛ'}
          </button>
          {/* после пятого убийства отменить обвинение нельзя, но вернуться к карте — можно */}
          <button
            onClick={onClose}
            title={forced ? 'Посмотреть карту — обвинение никуда не денется' : undefined}
            style={{
              flex: narrow ? 1 : undefined,
              width: compact ? 100 : 130,
              height: compact ? 42 : 50,
              borderRadius: 4,
              border: '1px solid oklch(0.36 0.015 55)',
              background: 'transparent',
              color: 'oklch(0.72 0.014 80)',
              fontFamily: FONT.mono,
              fontSize: 11,
              letterSpacing: '0.14em',
              cursor: 'pointer'
            }}
          >
            {forced ? '← К КАРТЕ' : 'ОТМЕНА'}
          </button>
          <button
            disabled={!ready}
            onClick={() => ready && onSubmit(job!, motiveId!)}
            style={{
              flex: narrow ? '1 0 100%' : 1,
              height: compact ? 44 : 50,
              borderRadius: 4,
              border: 'none',
              background: ready
                ? 'linear-gradient(180deg, oklch(0.56 0.17 27), oklch(0.46 0.16 27))'
                : 'oklch(0.3 0.02 60)',
              color: ready ? 'oklch(0.97 0.03 30)' : 'oklch(0.5 0.014 80)',
              fontFamily: FONT.display,
              fontSize: compact ? 18 : 22,
              fontWeight: 800,
              textTransform: 'uppercase',
              letterSpacing: compact ? '0.04em' : '0.09em',
              cursor: ready ? 'pointer' : 'not-allowed',
              boxShadow: ready ? '0 3px 0 oklch(0.34 0.12 27)' : 'none'
            }}
          >
            {ready ? 'Предъявить обвинение' : 'Выберите профессию и мотив'}
          </button>
        </div>
      </div>
    </div>
  );
}

function Tag({ text, fg, bd, dot }: { text: string; fg: string; bd: string; dot?: string }) {
  return (
    <span
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 4,
        padding: '1px 5px',
        borderRadius: 2,
        border: `1px solid ${bd}`,
        color: fg,
        fontFamily: FONT.mono,
        fontSize: 11,
        letterSpacing: 0,
        whiteSpace: 'nowrap'
      }}
    >
      {dot && <span style={{ width: 7, height: 7, borderRadius: 9999, background: dot }} />}
      {text}
    </span>
  );
}

function Label({ text }: { text: string }) {
  return (
    <div
      style={{
        fontFamily: FONT.mono,
        fontSize: 11,
        letterSpacing: '0.13em',
        color: P.gold,
        marginBottom: 9
      }}
    >
      {text}
    </div>
  );
}
