import type { Citizen } from '@citykiller/shared';
import { FONT, SHADOW } from '@/design/tokens';
import { Portrait } from './Portrait';
import { paperGrain } from '@/design/textures';
import { STAMP, inkGrunge } from '@/design/stampArt';
import { useDialog } from '@/hooks/useDialog';
import { useStage } from '@/hooks/useStage';

export interface FinalRow {
  label: string;
  value: string;
  strong?: boolean;
  tone?: 'ink' | 'good' | 'bad';
}

/** Строка сверки: что назвал детектив против того, что было на самом деле */
export interface VerdictRow {
  label: string;
  named: string;
  actual: string;
  correct: boolean;
  /** Жители за версиями — маленькое фото рядом с профессией */
  namedCitizen?: Citizen;
  actualCitizen?: Citizen;
}

interface FinalDialogProps {
  open: boolean;
  /** Версия детектива против разгадки — есть, только если обвинение предъявляли */
  verdict?: VerdictRow[];
  /** Исход дела: раскрыто детективом или ушло в висяк. Штамп ставится по делу, а не по игроку. */
  solved: boolean;
  reason: string | null;
  roomCode: string;
  turnNumber: number;
  rows: FinalRow[];
  /** Раскрытый убийца — его снимок из архива идёт в шапку дела */
  killer?: Citizen;
  onMenu: () => void;
}

const TONE_FG = {
  ink: 'oklch(0.24 0.02 60)',
  good: 'oklch(0.36 0.13 150)',
  bad: 'oklch(0.42 0.15 27)'
} as const;

function VerdictLine({ row }: { row: VerdictRow }) {
  return (
    <>
      <span
        style={{
          fontFamily: FONT.mono,
          fontSize: 11,
          letterSpacing: '0.07em',
          color: 'oklch(0.48 0.03 50)'
        }}
      >
        {row.label}
      </span>
      <span
        style={{
          fontSize: 14,
          lineHeight: 1.35,
          fontWeight: 600,
          color: row.correct ? TONE_FG.good : TONE_FG.bad,
          textDecoration: row.correct ? 'none' : 'line-through',
          textDecorationThickness: 1.5
        }}
      >
        {row.namedCitizen && <MiniFace citizen={row.namedCitizen} crossed={!row.correct} />}
        {row.named}
        <span
          style={{
            display: 'inline-block',
            marginLeft: 6,
            fontFamily: FONT.mono,
            fontSize: 11,
            letterSpacing: 0,
            textDecoration: 'none'
          }}
        >
          {row.correct ? 'ВЕРНО' : 'МИМО'}
        </span>
      </span>
      <span style={{ fontSize: 14, lineHeight: 1.35, fontWeight: 600, color: TONE_FG.ink }}>
        {row.actualCitizen && <MiniFace citizen={row.actualCitizen} />}
        {row.actual}
      </span>
    </>
  );
}

function MiniFace({ citizen, crossed = false }: { citizen: Citizen; crossed?: boolean }) {
  return (
    <Portrait
      citizen={citizen}
      size={26}
      ring={1.5}
      dead={crossed}
      style={{ display: 'inline-flex', verticalAlign: 'middle', marginRight: 7, marginTop: -3 }}
    />
  );
}

/**
 * Снимок убийцы из полицейского архива: отпечаток с белыми полями, ростовая
 * линейка поверх фона и табличка с номером дела в руках.
 */
function Mugshot({ citizen, roomCode }: { citizen: Citizen; roomCode: string }) {
  return (
    <div
      style={{
        flexShrink: 0,
        width: 132,
        padding: '6px 6px 0',
        background: 'oklch(0.97 0.01 85)',
        transform: 'rotate(2.2deg)',
        boxShadow: '0 10px 18px -8px rgba(0,0,0,.55)',
        position: 'relative'
      }}
    >
      <div style={{ position: 'relative' }}>
        <Portrait citizen={citizen} size={120} shape="photo" ring={0} />
        {/* ростовая линейка: риски слева и тонкие линии через весь кадр */}
        <div
          aria-hidden
          style={{
            position: 'absolute',
            inset: 0,
            pointerEvents: 'none',
            background:
              'repeating-linear-gradient(180deg, oklch(0.95 0.01 85 / .22) 0 1px, transparent 1px 15px)',
            mixBlendMode: 'screen'
          }}
        />
        <div
          aria-hidden
          style={{
            position: 'absolute',
            left: 0,
            top: 0,
            bottom: 0,
            width: 9,
            pointerEvents: 'none',
            background:
              'repeating-linear-gradient(180deg, oklch(0.97 0.01 85 / .8) 0 1.5px, transparent 1.5px 15px)'
          }}
        />
      </div>
      {/* табличка арестованного */}
      <div
        style={{
          margin: '-22px 14px 0',
          position: 'relative',
          padding: '4px 6px 5px',
          background: 'oklch(0.2 0.01 60)',
          border: '1px solid oklch(0.45 0.01 60)',
          textAlign: 'center'
        }}
      >
        <div
          style={{
            fontFamily: FONT.mono,
            fontSize: 11,
            letterSpacing: 0,
            color: 'oklch(0.75 0.01 80)'
          }}
        >
          ДЕЛО {roomCode}
        </div>
        <div
          style={{
            fontFamily: FONT.display,
            fontSize: 13,
            fontWeight: 700,
            textTransform: 'uppercase',
            lineHeight: 1.05,
            color: 'oklch(0.95 0.01 85)',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            whiteSpace: 'nowrap'
          }}
        >
          {citizen.job}
        </div>
      </div>
      <div
        style={{
          fontFamily: FONT.mono,
          fontSize: 11,
          letterSpacing: 0,
          color: 'oklch(0.45 0.02 60)',
          textAlign: 'center',
          padding: '5px 0 6px'
        }}
      >
        УБИЙЦА
      </div>
    </div>
  );
}

/**
 * Финал — печать на деле, а не диалог «Победа/Поражение».
 * Бумажный документ со штампом поверх: единственный светлый объект на затемнённом столе.
 */
export function FinalDialog({
  open,
  verdict,
  solved,
  reason,
  roomCode,
  turnNumber,
  rows,
  killer,
  onMenu
}: FinalDialogProps) {
  const { compact, width } = useStage();
  const box = useDialog<HTMLDivElement>(open);
  if (!open) return null;
  const narrow = compact && width < 560;

  const stampInk = solved ? 'oklch(0.42 0.14 150)' : 'oklch(0.45 0.17 27)';

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 70,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: compact ? 8 : 24,
        background: 'oklch(0.12 0.01 55 / .86)',
        backdropFilter: 'blur(3px)'
      }}
    >
      <div
        ref={box}
        role="dialog"
        aria-modal
        aria-label={solved ? 'Дело раскрыто' : 'Убийца ушёл'}
        tabIndex={-1}
        style={{
          position: 'relative',
          width: '100%',
          maxWidth: verdict && verdict.length > 0 ? 600 : killer ? 540 : 460,
          maxHeight: `calc(var(--stage-h, 100vh) - ${compact ? 16 : 48}px)`,
          overflowX: 'hidden',
          overflowY: 'auto',
          background: 'oklch(0.91 0.024 84)',
          borderRadius: 2,
          padding: narrow ? '20px 16px' : '30px 28px',
          boxSizing: 'border-box',
          boxShadow: '0 26px 54px -16px rgba(0,0,0,.85)'
        }}
      >
        {/* штамп: резиновая рамка и «плохо пропечатанное» слово; без арта — рамка CSS */}
        {STAMP.frame ? (
          <div
            style={{
              position: 'absolute',
              right: -14,
              top: killer ? 178 : 22,
              transform: 'rotate(9deg)',
              zIndex: 2,
              padding: '14px 30px 12px',
              mixBlendMode: 'multiply',
              opacity: 0.92,
              color: stampInk
            }}
          >
            <div
              aria-hidden
              style={{
                position: 'absolute',
                inset: 0,
                background: stampInk,
                WebkitMask: `url(${STAMP.frame}) center / 100% 100% no-repeat`,
                mask: `url(${STAMP.frame}) center / 100% 100% no-repeat`
              }}
            />
            <div
              style={{
                position: 'relative',
                fontFamily: FONT.display,
                fontSize: 38,
                fontWeight: 800,
                letterSpacing: '0.1em',
                lineHeight: 1,
                ...inkGrunge(220)
              }}
            >
              {solved ? 'РАСКРЫТО' : 'ВИСЯК'}
            </div>
          </div>
        ) : (
          <div
            style={{
              position: 'absolute',
              right: -14,
              top: killer ? 182 : 26,
              transform: 'rotate(9deg)',
              zIndex: 2,
              border: `4px solid ${solved ? 'oklch(0.42 0.14 150)' : 'oklch(0.45 0.17 27)'}`,
              color: solved ? 'oklch(0.38 0.14 150)' : 'oklch(0.42 0.17 27)',
              fontFamily: FONT.display,
              fontSize: 38,
              fontWeight: 800,
              letterSpacing: '0.1em',
              padding: '5px 18px',
              borderRadius: 3,
              background: 'oklch(0.91 0.024 84 / .7)'
            }}
          >
            {solved ? 'РАСКРЫТО' : 'ВИСЯК'}
          </div>
        )}

        <div style={{ display: 'flex', alignItems: 'flex-start', gap: 18 }}>
        <div style={{ flex: 1, minWidth: 0 }}>
        <div
          style={{
            fontFamily: FONT.mono,
            fontSize: 11,
            letterSpacing: '0.16em',
            color: 'oklch(0.45 0.03 50)'
          }}
        >
          ДЕЛО № {roomCode} · ЗАКРЫТО НА ХОДУ {turnNumber}
        </div>

        <h3
          style={{
            margin: '12px 0 0',
            maxWidth: 300,
            fontFamily: FONT.display,
            fontSize: narrow ? 40 : 52,
            fontWeight: 800,
            textTransform: 'uppercase',
            lineHeight: 0.9,
            color: 'oklch(0.24 0.02 60)',
            // типографская краска легла неровно
            ...inkGrunge(300)
          }}
        >
          {solved ? 'Дело раскрыто' : 'Убийца ушёл'}
        </h3>
        </div>
        {killer && <Mugshot citizen={killer} roomCode={roomCode} />}
        </div>

        <div style={{ height: 1, background: 'oklch(0.5 0.03 55 / .4)', margin: '20px 0' }} />

        {/* сверка: версия детектива рядом с разгадкой — видно, где именно ошибка */}
        {verdict && verdict.length > 0 && (
          <>
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: `${narrow ? 62 : 84}px minmax(0, 1fr) minmax(0, 1fr)`,
                columnGap: narrow ? 8 : 12,
                rowGap: 10,
                alignItems: 'baseline'
              }}
            >
              <span />
              {['ВЕРСИЯ ДЕТЕКТИВА', 'НА САМОМ ДЕЛЕ'].map(h => (
                <span
                  key={h}
                  style={{
                    fontFamily: FONT.mono,
                    fontSize: 11,
                    letterSpacing: '0.04em',
                    color: 'oklch(0.48 0.03 50)'
                  }}
                >
                  {h}
                </span>
              ))}
              {verdict.map(v => (
                <VerdictLine key={v.label} row={v} />
              ))}
            </div>
            <div style={{ height: 1, background: 'oklch(0.5 0.03 55 / .4)', margin: '20px 0' }} />
          </>
        )}

        <div style={{ display: 'flex', flexDirection: 'column', gap: 13 }}>
          {rows.map(r => (
            <div key={r.label} style={{ display: 'flex', alignItems: 'baseline', gap: 14 }}>
              <span
                style={{
                  width: narrow ? 92 : 126,
                  flexShrink: 0,
                  fontFamily: FONT.mono,
                  fontSize: 11,
                  letterSpacing: '0.07em',
                  color: 'oklch(0.48 0.03 50)'
                }}
              >
                {r.label}
              </span>
              <span
                style={{
                  flex: 1,
                  minWidth: 0,
                  fontSize: 15,
                  fontWeight: r.strong ? 600 : 400,
                  color: TONE_FG[r.tone ?? 'ink'],
                  lineHeight: 1.4
                }}
              >
                {r.value}
              </span>
            </div>
          ))}
        </div>

        {reason && (
          <>
            <div style={{ height: 1, background: 'oklch(0.5 0.03 55 / .4)', margin: '20px 0' }} />
            <p style={{ margin: 0, fontSize: 13, lineHeight: 1.55, color: 'oklch(0.34 0.02 55)' }}>
              {reason}
            </p>
          </>
        )}

        <div style={{ height: 1, background: 'oklch(0.5 0.03 55 / .4)', margin: '20px 0' }} />

        <button
          onClick={onMenu}
          style={{
            width: '100%',
            height: 46,
            borderRadius: 3,
            border: 'none',
            background: 'oklch(0.28 0.02 60)',
            color: 'oklch(0.93 0.02 85)',
            fontFamily: FONT.display,
            fontSize: 18,
            fontWeight: 700,
            textTransform: 'uppercase',
            letterSpacing: '0.08em',
            cursor: 'pointer',
            boxShadow: SHADOW.card
          }}
        >
          Новое дело
        </button>

        {/* зернистость бумаги */}
        <div
          style={{
            position: 'absolute',
            inset: 0,
            pointerEvents: 'none',
            ...paperGrain()
          }}
        />
      </div>
    </div>
  );
}
