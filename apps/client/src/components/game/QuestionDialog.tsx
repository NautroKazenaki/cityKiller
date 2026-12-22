import { useState } from 'react';
import type { Citizen, QuestionAttribute, QuestionValue } from '@citykiller/shared';
import { FONT, P, RADIUS, SHADOW } from '@/design/tokens';
import { ATTRIBUTE_LABELS, ATTRIBUTE_VALUES, GROUP_LABELS, questionText } from '@/lib/labels';
import { leatherBackground } from '@/design/textures';
import { useDialog } from '@/hooks/useDialog';
import type { AnswerPreview } from '@/lib/deduction';
import { GroupPin } from './GroupPin';
import { Portrait } from './Portrait';

interface QuestionDialogProps {
  citizen: Citizen | null;
  viaDiner: boolean;
  /** Сколько подозреваемых оставит каждый ответ */
  preview: (attribute: QuestionAttribute, value: QuestionValue) => AnswerPreview;
  onSubmit: (attribute: QuestionAttribute, value: QuestionValue) => void;
  onClose: () => void;
}

/**
 * Вопрос жителю. Модалка оправдана: вопрос тратит возможность и ответ уже не отменить.
 * Спрашивать можно только о характеристиках убийцы — четыре признака, значения на выбор.
 */
export function QuestionDialog({ citizen, viaDiner, preview, onSubmit, onClose }: QuestionDialogProps) {
  const [attribute, setAttribute] = useState<QuestionAttribute>('sex');
  const [value, setValue] = useState<QuestionValue>('male');

  const box = useDialog<HTMLDivElement>(!!citizen, onClose);

  if (!citizen) return null;
  const outcome = preview(attribute, value);
  const attributes = Object.keys(ATTRIBUTE_LABELS) as QuestionAttribute[];

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 60,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: 'oklch(0.12 0.01 55 / .78)',
        backdropFilter: 'blur(2px)'
      }}
      onClick={onClose}
    >
      <div
        ref={box}
        role="dialog"
        aria-modal
        aria-label={`Допрос: ${citizen.job}`}
        tabIndex={-1}
        onClick={e => e.stopPropagation()}
        style={{
          width: 560,
          maxWidth: 'calc(var(--stage-w, 100vw) - 20px)',
          maxHeight: 'calc(var(--stage-h, 100vh) - 16px)',
          background: leatherBackground(),
          border: '1px solid oklch(0.3 0.015 55)',
          borderRadius: RADIUS.panel,
          boxShadow: SHADOW.panel,
          overflowX: 'hidden',
          overflowY: 'auto'
        }}
      >
        <div
          style={{
            padding: '11px 15px',
            borderBottom: '1px solid oklch(0.28 0.015 55)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between'
          }}
        >
          <span
            style={{
              fontFamily: FONT.mono,
              fontSize: 11,
              letterSpacing: '0.16em',
              color: 'oklch(0.6 0.014 80)'
            }}
          >
            ДОПРОС · ТРАТИТ ВОЗМОЖНОСТЬ
          </span>
          {viaDiner && (
            <span
              style={{
                fontFamily: FONT.mono,
                fontSize: 11,
                letterSpacing: '0.01em',
                padding: '3px 7px',
                borderRadius: 2,
                background: 'oklch(0.28 0.015 55)',
                color: 'oklch(0.72 0.014 80)'
              }}
            >
              ЧЕРЕЗ ЗАКУСОЧНУЮ
            </span>
          )}
        </div>

        <div
          style={{
            padding: '15px 18px',
            display: 'flex',
            gap: 13,
            alignItems: 'center',
            borderBottom: '1px solid oklch(0.28 0.015 55)'
          }}
        >
          <Portrait citizen={citizen} size={50} ring={3} style={{ boxShadow: SHADOW.card }} />
          <div>
            <div style={{ fontSize: 15, fontWeight: 600, color: P.ink }}>{citizen.job}</div>
            <div
              style={{
                fontFamily: FONT.mono,
                fontSize: 11,
                color: 'oklch(0.62 0.014 80)',
                marginTop: 2,
                display: 'flex',
                alignItems: 'center',
                gap: 5
              }}
            >
              <GroupPin group={citizen.group} size={16} style={{ margin: '-2px 0' }} />
              {GROUP_LABELS[citizen.group].toUpperCase()}
            </div>
          </div>
        </div>

        <div style={{ padding: 18, display: 'flex', flexDirection: 'column', gap: 14 }}>
          <Row label="О ЧЁМ СПРОСИТЬ">
            {attributes.map(attr => (
              <Chip
                key={attr}
                label={ATTRIBUTE_LABELS[attr]}
                on={attribute === attr}
                onClick={() => {
                  setAttribute(attr);
                  setValue(ATTRIBUTE_VALUES[attr][0].value);
                }}
              />
            ))}
          </Row>

          <Row label="ЗНАЧЕНИЕ">
            {ATTRIBUTE_VALUES[attribute].map(option => (
              <Chip
                key={String(option.value)}
                label={option.label}
                on={value === option.value}
                onClick={() => setValue(option.value)}
              />
            ))}
          </Row>

          <div
            style={{
              padding: '13px 15px',
              borderRadius: 4,
              background: 'oklch(0.26 0.03 78 / .5)',
              border: '1px solid oklch(0.42 0.06 78)',
              textAlign: 'center'
            }}
          >
            <span
              style={{
                fontFamily: FONT.display,
                fontSize: 24,
                fontWeight: 700,
                color: 'oklch(0.92 0.05 82)'
              }}
            >
              «{questionText(attribute, value)}»
            </span>
          </div>

          <Outcome outcome={outcome} />

          <div style={{ display: 'flex', gap: 9 }}>
            <button
              onClick={onClose}
              style={{
                width: 130,
                height: 46,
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
              ОТМЕНА
            </button>
            <button
              onClick={() => onSubmit(attribute, value)}
              style={{
                flex: 1,
                height: 46,
                borderRadius: 4,
                border: 'none',
                background: 'linear-gradient(180deg, oklch(0.76 0.12 78), oklch(0.66 0.12 76))',
                color: 'oklch(0.2 0.05 60)',
                fontFamily: FONT.display,
                fontSize: 19,
                fontWeight: 800,
                textTransform: 'uppercase',
                letterSpacing: '0.09em',
                cursor: 'pointer',
                boxShadow: '0 3px 0 oklch(0.5 0.1 72)'
              }}
            >
              Задать вопрос
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

/** Что изменит ответ: по этим двум числам и выбирают вопрос */
function Outcome({ outcome }: { outcome: AnswerPreview }) {
  const { now, yes, no, yesConflicts, noConflicts } = outcome;
  const useless = (yes === now || no === now) && (yes === 0 || no === 0);
  const cell = (label: string, left: number, conflict: boolean) => (
    <div
      style={{
        flex: 1,
        minWidth: 0,
        padding: '9px 12px',
        borderRadius: 4,
        border: `1px solid ${conflict ? 'oklch(0.45 0.1 27)' : 'oklch(0.33 0.015 55)'}`,
        background: conflict ? 'oklch(0.26 0.05 27 / .45)' : 'oklch(0.21 0.012 55)'
      }}
    >
      <div style={{ fontSize: 12.5, color: 'oklch(0.72 0.014 80)' }}>Если «{label}»</div>
      <div style={{ marginTop: 2, fontSize: 14, fontWeight: 600, color: conflict ? 'oklch(0.86 0.08 30)' : P.ink }}>
        {conflict ? 'кто-то солгал' : left === now ? 'никого не исключит' : left === 0 ? 'никого не останется' : `останется ${left}`}
      </div>
    </div>
  );
  return (
    <div aria-live="polite">
      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10, marginBottom: 7, fontSize: 12.5, color: 'oklch(0.72 0.014 80)' }}>
        <span>Если поверить ответу</span>
        <span>сейчас под подозрением: {now}</span>
      </div>
      <div style={{ display: 'flex', gap: 7 }}>
        {cell('да', yes, yesConflicts)}
        {cell('нет', no, noConflicts)}
      </div>
      {useless && (
        <p style={{ margin: '7px 0 0', fontSize: 12.5, lineHeight: 1.45, color: 'oklch(0.8 0.08 80)' }}>
          Журнал уже отвечает на этот вопрос. Спрашивать стоит, только чтобы поймать на лжи.
        </p>
      )}
    </div>
  );
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <div
        style={{
          fontFamily: FONT.mono,
          fontSize: 11,
          letterSpacing: '0.11em',
          color: 'oklch(0.6 0.014 80)',
          marginBottom: 7
        }}
      >
        {label}
      </div>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>{children}</div>
    </div>
  );
}

function Chip({ label, on, onClick }: { label: string; on: boolean; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      aria-pressed={on}
      style={{
        height: 38,
        padding: '0 13px',
        borderRadius: 3,
        border: `1px solid ${on ? 'oklch(0.52 0.12 78)' : 'oklch(0.36 0.015 55)'}`,
        background: on ? 'oklch(0.3 0.05 78)' : 'oklch(0.26 0.014 55)',
        color: on ? 'oklch(0.93 0.05 82)' : 'oklch(0.8 0.012 80)',
        fontSize: 13,
        fontWeight: on ? 600 : 500,
        cursor: 'pointer'
      }}
    >
      {label}
    </button>
  );
}
