import type { Citizen, KillerView, PendingQuestion } from '@citykiller/shared';
import { FONT, P, RADIUS, SHADOW } from '@/design/tokens';
import { useDialog } from '@/hooks/useDialog';
import { useTypewriter } from '@/hooks/useTypewriter';
import { EMPTY_FILTER, answerPreview, excludedByAnswers } from '@/lib/deduction';
import { Portrait } from './Portrait';
import { GROUP_LABELS, HEIGHT_SHORT, questionText } from '@/lib/labels';
import { leatherBackground } from '@/design/textures';

interface AnswerDialogProps {
  question: PendingQuestion | null;
  citizen: Citizen | null;
  /** Спрашивают самого убийцу (а не помощника) */
  isSelf: boolean;
  text: string;
  /** Уже данные ответы: с ними новая ложь не должна спорить */
  view: KillerView;
  onAnswer: (answer: boolean) => void;
}

/**
 * Ответ убийцы на допрос. Модалка оправдана: ответ необратим и меняет допросный лист детектива.
 * За обычного жителя движок заставит ответить честно, за себя и группу-помощника — выбор игрока.
 */
export function AnswerDialog({ question, citizen, isSelf, text, view, onAnswer }: AnswerDialogProps) {
  const box = useDialog<HTMLDivElement>(!!question && !!citizen);
  if (!question || !citizen) return null;
  const mayLie = !question.mustBeHonest;

  // что детектив уже слышал о том же признаке и от этого же жителя
  const heard = view.answers
    .filter(a => a.attribute === question.attribute || a.citizenId === question.citizenId)
    .slice(-4)
    .reverse();
  const outcome = answerPreview(view, [], EMPTY_FILTER, question.attribute, question.value);
  const killer = view.citizens.find(c => c.id === view.killer.citizenId)!;
  const fits = killer[question.attribute] === question.value;
  const alreadyOut = excludedByAnswers(killer, view.answers);
  const effect = (answer: boolean): string => {
    if (answer ? outcome.yesConflicts : outcome.noConflicts) return 'спорит с прежними ответами — выдаст ложь';
    const left = answer ? outcome.yes : outcome.no;
    const you = alreadyOut
      ? 'вы и так вне подозрений'
      : fits === answer
        ? 'вы остаётесь под подозрением'
        : 'отводит подозрение от вас';
    return `${you} · подозреваемых: ${left}`;
  };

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
    >
      <div
        ref={box}
        role="dialog"
        aria-modal
        aria-label={`Допрос: ${citizen.job}`}
        tabIndex={-1}
        style={{
          width: 520,
          maxWidth: 'calc(var(--stage-w, 100vw) - 20px)',
          maxHeight: 'calc(var(--stage-h, 100vh) - 16px)',
          background: leatherBackground(),
          border: `1px solid ${mayLie ? 'oklch(0.42 0.09 300)' : 'oklch(0.3 0.015 55)'}`,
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
            ДОПРОС · ОТВЕТ НЕОБРАТИМ
          </span>
          {question.viaDiner && (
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

        <div style={{ padding: 18, display: 'flex', gap: 14, alignItems: 'center' }}>
          <Portrait citizen={citizen} size={52} ring={3} style={{ boxShadow: SHADOW.card }} />
          <div style={{ minWidth: 0 }}>
            <div style={{ fontSize: 16, fontWeight: 600, color: P.ink }}>{citizen.job}</div>
            <div
              style={{
                fontFamily: FONT.mono,
                fontSize: 11,
                color: 'oklch(0.62 0.014 80)',
                marginTop: 3
              }}
            >
              {citizen.sex === 'male' ? '♂' : '♀'} {citizen.age} · {citizen.size} ·{' '}
              {HEIGHT_SHORT[citizen.height].toUpperCase()} · {GROUP_LABELS[citizen.group].toUpperCase()}
            </div>
          </div>
        </div>

        <div style={{ padding: '0 18px 6px' }}>
          <p
            style={{
              margin: 0,
              fontFamily: FONT.display,
              fontSize: 26,
              fontWeight: 700,
              lineHeight: 1.1,
              color: P.ink
            }}
          >
            <TypedQuestion key={question.id} text={`«${text}»`} />
          </p>
        </div>

        {heard.length > 0 && (
          <div style={{ padding: '10px 18px 0' }}>
            <div style={{ fontSize: 12.5, color: 'oklch(0.66 0.014 80)' }}>Детектив уже слышал:</div>
            {heard.map(a => (
              <div
                key={a.id}
                style={{ marginTop: 4, fontFamily: FONT.mono, fontSize: 12, lineHeight: 1.45, color: 'oklch(0.82 0.012 80)' }}
              >
                {view.citizens.find(c => c.id === a.citizenId)?.job}: «{questionText(a.attribute, a.value)}» —{' '}
                <b>{a.answer ? 'да' : 'нет'}</b>
              </div>
            ))}
          </div>
        )}

        <div style={{ padding: 18, display: 'flex', flexDirection: 'column', gap: 12 }}>
          {mayLie ? (
            <>
              <div
                style={{
                  padding: '10px 12px',
                  borderRadius: 4,
                  background: 'oklch(0.28 0.05 300 / .45)',
                  border: '1px solid oklch(0.45 0.09 300)'
                }}
              >
                <div
                  style={{
                    fontFamily: FONT.mono,
                    fontSize: 11,
                    letterSpacing: '0.09em',
                    color: 'oklch(0.85 0.09 300)'
                  }}
                >
                  {isSelf ? 'ЭТО ВЫ · МОЖНО СОЛГАТЬ' : 'ГРУППА-ПОМОЩНИК · МОЖНО СОЛГАТЬ'}
                </div>
                <div style={{ fontSize: 12.5, color: 'oklch(0.86 0.03 300)', marginTop: 4 }}>
                  Правдивый ответ: «{question.truth ? 'Да' : 'Нет'}»
                </div>
              </div>
              <div style={{ display: 'flex', gap: 9 }}>
                <AnswerButton label="Ответить «Да»" note={effect(true)} tone="yes" onClick={() => onAnswer(true)} />
                <AnswerButton label="Ответить «Нет»" note={effect(false)} tone="no" onClick={() => onAnswer(false)} />
              </div>
            </>
          ) : (
            <>
              <p style={{ margin: 0, fontSize: 12.5, lineHeight: 1.5, color: 'oklch(0.72 0.014 80)' }}>
                Этот житель не ваш персонаж и не из группы-помощника — по правилам вы обязаны
                ответить честно.
              </p>
              <AnswerButton
                label={`Ответить честно: «${question.truth ? 'Да' : 'Нет'}»`}
                tone="honest"
                onClick={() => onAnswer(question.truth)}
              />
            </>
          )}
        </div>
      </div>
    </div>
  );
}

function AnswerButton({
  label,
  note,
  tone,
  onClick
}: {
  label: string;
  /** Чем обернётся ответ, если детектив поверит */
  note?: string;
  tone: 'yes' | 'no' | 'honest';
  onClick: () => void;
}) {
  const look =
    tone === 'honest'
      ? {
          bg: 'linear-gradient(180deg, oklch(0.76 0.12 78), oklch(0.66 0.12 76))',
          fg: 'oklch(0.2 0.05 60)',
          bd: 'none',
          shadow: '0 3px 0 oklch(0.5 0.1 72)'
        }
      : tone === 'yes'
        ? {
            bg: 'oklch(0.32 0.07 150)',
            fg: 'oklch(0.9 0.1 150)',
            bd: '1px solid oklch(0.45 0.1 150)',
            shadow: 'none'
          }
        : {
            bg: 'oklch(0.28 0.015 55)',
            fg: 'oklch(0.88 0.012 80)',
            bd: '1px solid oklch(0.4 0.015 55)',
            shadow: 'none'
          };

  return (
    <button
      onClick={onClick}
      style={{
        flex: 1,
        minWidth: 0,
        minHeight: 46,
        padding: '8px 10px',
        borderRadius: 4,
        border: look.bd,
        background: look.bg,
        color: look.fg,
        fontFamily: FONT.display,
        fontSize: 19,
        fontWeight: 800,
        textTransform: 'uppercase',
        letterSpacing: '0.09em',
        cursor: 'pointer',
        boxShadow: look.shadow
      }}
    >
      {label}
      {note && (
        <span
          style={{
            display: 'block',
            marginTop: 4,
            fontFamily: FONT.sans,
            fontSize: 12,
            fontWeight: 400,
            lineHeight: 1.35,
            letterSpacing: 0,
            textTransform: 'none',
            opacity: 0.9
          }}
        >
          {note}
        </span>
      )}
    </button>
  );
}

/** Вопрос детектива печатается машинкой — так ощущается, что его задают прямо сейчас */
function TypedQuestion({ text }: { text: string }) {
  const { shown, done } = useTypewriter(text, { cps: 40 });
  return (
    <>
      {shown}
      {!done && <span style={{ opacity: 0.5 }}>▌</span>}
    </>
  );
}
