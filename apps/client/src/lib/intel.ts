import type { AnsweredQuestion, DetectiveView, KillerView, PoliceTokenAnswer } from '@citykiller/shared';
import type { CitizenIntel } from '@/components/game/CitizenIntel';
import type { Deduction } from './deduction';
import { GROUP_LABELS, questionText } from './labels';

function answerNotes(
  citizenId: number,
  answers: AnsweredQuestion[],
  ignored: string[] = [],
  conflicts: Set<string> = new Set()
): CitizenIntel['notes'] {
  return answers
    .filter(a => a.citizenId === citizenId)
    .map(a => ({
      text:
        `Ход ${a.turnNumber}: «${questionText(a.attribute, a.value)}» — ${a.answer ? 'ДА' : 'НЕТ'}` +
        (a.viaDiner ? ' · закусочная' : '') +
        (ignored.includes(a.id) ? ' · не верю' : conflicts.has(a.id) ? ' · противоречие' : ''),
      tone: ignored.includes(a.id) ? ('plain' as const) : conflicts.has(a.id) ? ('bad' as const) : undefined
    }));
}

function policeNotes(citizenId: number, policeAnswers: PoliceTokenAnswer[]): CitizenIntel['notes'] {
  return policeAnswers
    .filter(a => a.citizenId === citizenId)
    .map(a => ({
      text: `Ход ${a.turnNumber} · жетон: убийца ${a.canKill ? 'МОГ' : 'НЕ МОГ'} убить его — честно`,
      tone: 'police' as const
    }));
}

/** Что детектив знает о жителе: слежка, допросы, честные ответы, вывод журнала */
export function detectiveIntel(
  view: DetectiveView,
  deduction: Deduction,
  ignored: string[]
): (citizenId: number) => CitizenIntel {
  const aliveCount = view.positions.filter(p => !p.isDead).length;
  // бейдж подозрения имеет смысл, только когда журнал уже кого-то исключил
  const informative = deduction.suspectIds.size < aliveCount;

  return citizenId => {
    const badges: CitizenIntel['badges'] = [];
    if (view.policeTokens.some(t => t.citizenId === citizenId)) {
      badges.push({ label: 'ЖЕТОН СЛЕЖКИ', tone: 'police' });
    }
    if (view.turn.questionedCitizenIds.includes(citizenId)) {
      badges.push({ label: 'УЖЕ СПРОСИЛИ', tone: 'plain' });
    }
    const pos = view.positions.find(p => p.citizenId === citizenId);
    if (informative && pos && !pos.isDead) {
      badges.push(
        deduction.suspectIds.has(citizenId)
          ? { label: 'ПОД ПОДОЗРЕНИЕМ', tone: 'gold' }
          : { label: 'ИСКЛЮЧЁН ЖУРНАЛОМ', tone: 'plain' }
      );
    }
    return {
      badges,
      notes: [
        ...policeNotes(citizenId, view.policeAnswers),
        ...answerNotes(citizenId, view.answers, ignored, deduction.conflicts)
      ]
    };
  };
}

/** Что важно убийце: он сам, помощники, можно ли убить этой ночью, под слежкой ли житель */
export function killerIntel(view: KillerView): (citizenId: number) => CitizenIntel {
  return citizenId => {
    const citizen = view.citizens.find(c => c.id === citizenId);
    const badges: CitizenIntel['badges'] = [];
    const notes: CitizenIntel['notes'] = [];
    if (citizenId === view.killer.citizenId) {
      badges.push({ label: 'ЭТО ВЫ', tone: 'gold' });
      notes.push({ text: 'На допросе можете лгать', tone: 'gold' });
    } else if (view.allyGroupChosen && citizen?.group === view.killer.allyGroup) {
      badges.push({ label: 'ПОМОЩНИК', tone: 'violet' });
      notes.push({ text: `Группа «${GROUP_LABELS[view.killer.allyGroup]}» может солгать за вас`, tone: 'violet' });
    }
    if (view.phase === 'night' && citizenId !== view.killer.citizenId) {
      if (view.validKillTargets.includes(citizenId)) badges.push({ label: 'МОЖНО УБИТЬ', tone: 'blood' });
      else notes.push({ text: 'Этой ночью убить нельзя: мотив или правила' });
    }
    if (view.policeTokens.some(t => t.citizenId === citizenId)) {
      badges.push({ label: 'ПОД СЛЕЖКОЙ', tone: 'police' });
      notes.push({ text: 'Детектив получит про него честный ответ', tone: 'police' });
    }
    notes.push(...answerNotes(citizenId, view.answers));
    return { badges, notes };
  };
}
