import { useCallback, useEffect, useRef, useState } from 'react';
import type { Citizen, DetectiveView } from '@citykiller/shared';
import { FONT, LAYOUT, P } from '@/design/tokens';
import { questionText } from '@/lib/labels';
import { isDialogOpen } from '@/hooks/useDialog';
import { useStage } from '@/hooks/useStage';
import { useTypewriter } from '@/hooks/useTypewriter';
import { Portrait } from './Portrait';

type Slip =
  | { kind: 'pending'; key: string; citizen: Citizen; question: string; viaDiner: boolean }
  | { kind: 'answer'; key: string; citizen: Citizen; question: string; answer: boolean; viaDiner: boolean }
  | { kind: 'police'; key: string; citizen: Citizen; canKill: boolean };

const HOLD_MS = 6500;

/**
 * Листок с показаниями. Детектив задал вопрос — листок ложится на левую колонку, не
 * закрывая карту (на телефоне — поверх верхнего края карты, больше негде), вопрос
 * впечатывается машинкой, пока убийца думает над ответом; пришёл ответ — он
 * допечатывается со звонком каретки. Ответ по жетону — такой же листок, но синий и «честный».
 */
export function AnswerSlip({ view }: { view: DetectiveView }) {
  const seen = useRef<{ id: string; answers: number; police: number; pending: string | null } | null>(null);
  const [slip, setSlip] = useState<Slip | null>(null);
  const clear = useCallback(() => setSlip(null), []);

  useEffect(() => {
    const before = seen.current;
    const pendingId = view.pendingQuestion?.id ?? null;
    seen.current = {
      id: view.id,
      answers: view.answers.length,
      police: view.policeAnswers.length,
      pending: pendingId
    };
    if (!before || before.id !== view.id) return;
    const job = (id: number) => view.citizens.find(c => c.id === id)!;

    if (view.answers.length > before.answers) {
      const a = view.answers[view.answers.length - 1];
      setSlip({
        kind: 'answer',
        key: a.id,
        citizen: job(a.citizenId),
        question: questionText(a.attribute, a.value),
        answer: a.answer,
        viaDiner: a.viaDiner
      });
      return;
    }
    if (view.policeAnswers.length > before.police) {
      const a = view.policeAnswers[view.policeAnswers.length - 1];
      setSlip({ kind: 'police', key: `police-${a.citizenId}-${a.turnNumber}`, citizen: job(a.citizenId), canKill: a.canKill });
      return;
    }
    if (pendingId && pendingId !== before.pending && view.pendingQuestion) {
      const q = view.pendingQuestion;
      setSlip({
        kind: 'pending',
        key: q.id,
        citizen: job(q.citizenId),
        question: questionText(q.attribute, q.value),
        viaDiner: q.viaDiner
      });
    }
  }, [view]);

  if (!slip) return null;
  return <SlipCard key={slip.key + slip.kind} slip={slip} onDone={clear} />;
}

function SlipCard({ slip, onDone }: { slip: Slip; onDone: () => void }) {
  const { compact, width } = useStage();
  const police = slip.kind === 'police';
  const question =
    slip.kind === 'police'
      ? `Мог бы убийца убить ${slip.citizen.job.toLowerCase()} прямо сейчас?`
      : slip.question;
  // вопрос печатается только пока ждём ответа; пришедший ответ допечатывается к готовому вопросу
  const q = useTypewriter(`«${question}»`, { sound: slip.kind === 'pending', cps: 44 });
  const answerText =
    slip.kind === 'answer'
      ? `— ${slip.answer ? 'Да' : 'Нет'}.`
      : slip.kind === 'police'
        ? `— ${slip.canKill ? 'Мог' : 'Не мог'}. Ответ честный.`
        : '';
  const a = useTypewriter(answerText, { delayMs: slip.kind === 'pending' ? 0 : 250, bell: true, cps: 22 });
  const shownQuestion = slip.kind === 'pending' ? q.shown : `«${question}»`;

  useEffect(() => {
    if (slip.kind === 'pending' || !a.done) return;
    const t = window.setTimeout(onDone, HOLD_MS);
    return () => window.clearTimeout(t);
  }, [slip.kind, a.done, onDone]);

  // Esc убирает листок, пока поверх него не открыто окно
  useEffect(() => {
    if (slip.kind === 'pending') return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isDialogOpen()) onDone();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [slip.kind, onDone]);

  return (
    <div
      role="status"
      onClick={slip.kind === 'pending' ? undefined : onDone}
      style={{
        position: 'absolute',
        left: compact ? 10 : LAYOUT.pad - 4,
        top: compact ? 8 : LAYOUT.topBar + 8,
        zIndex: 40,
        width: compact ? Math.min(420, width - 20) : LAYOUT.leftCol + 8,
        display: 'flex',
        gap: 13,
        padding: '12px 15px 13px',
        background: P.paper,
        color: P.paperInk,
        borderRadius: 2,
        borderLeft: `4px solid ${police ? P.police : P.gold}`,
        boxShadow: '0 2px 0 rgba(0,0,0,.28), 0 18px 30px -12px rgba(0,0,0,.85)',
        cursor: slip.kind === 'pending' ? 'default' : 'pointer',
        animation: 'ck-slip .28s ease-out both',
        transform: 'rotate(-0.8deg)'
      }}
    >
      <Portrait citizen={slip.citizen} size={50} shape="photo" ring={0} />
      <div style={{ minWidth: 0, flex: 1 }}>
        {slip.kind !== 'pending' && (
          <span
            aria-hidden
            style={{ float: 'right', marginLeft: 8, fontFamily: FONT.mono, fontSize: 16, lineHeight: 1, color: 'oklch(0.5 0.03 60)' }}
          >
            ×
          </span>
        )}
        <div
          style={{
            fontFamily: FONT.mono,
            fontSize: 11,
            letterSpacing: '0.09em',
            color: police ? 'oklch(0.42 0.1 252)' : 'oklch(0.48 0.06 70)'
          }}
        >
          {police
            ? 'ЖЕТОН СЛЕЖКИ · ЧЕСТНЫЙ ОТВЕТ'
            : `ПОКАЗАНИЯ${slip.viaDiner ? ' · ЧЕРЕЗ ЗАКУСОЧНУЮ' : ''}`}
          {' · '}
          {slip.citizen.job.toUpperCase()}
        </div>
        <div style={{ marginTop: 5, fontFamily: FONT.mono, fontSize: 14, lineHeight: 1.45, minHeight: 20 }}>
          {shownQuestion}
          {slip.kind === 'pending' && q.done && (
            <span style={{ color: 'oklch(0.5 0.03 60)' }}>
              {' '}
              <span style={{ animation: 'ck-caret 1s steps(1) infinite' }}>▌</span>
            </span>
          )}
        </div>
        {slip.kind !== 'pending' && (
          <div
            style={{
              marginTop: 2,
              fontFamily: FONT.mono,
              fontSize: 17,
              fontWeight: 600,
              color:
                slip.kind === 'police'
                  ? 'oklch(0.38 0.1 252)'
                  : slip.answer
                    ? 'oklch(0.36 0.1 150)'
                    : 'oklch(0.42 0.13 28)'
            }}
          >
            {a.shown}
          </div>
        )}
        {slip.kind === 'pending' && q.done && (
          <div style={{ marginTop: 3, fontFamily: FONT.mono, fontSize: 11, letterSpacing: '0.05em', color: 'oklch(0.5 0.03 60)' }}>
            ЖИТЕЛЬ ОБДУМЫВАЕТ ОТВЕТ
          </div>
        )}
      </div>
    </div>
  );
}
