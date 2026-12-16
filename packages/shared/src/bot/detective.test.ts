import { describe, expect, it } from 'vitest';
import { aliveCitizensIn, getNeighbors } from '../board';
import { applyCommand, getValidKillTargets } from '../engine';
import { getMotive } from '../motives';
import { createGame } from '../setup';
import type { GameCommand, GameState, PlayerRole } from '../types';
import { consistentHypotheses, decideDetective, motiveProbabilities, motiveScores } from './detective';
import {
  chooseAllyGroup,
  chooseReplacementGroup,
  decideAnswer,
  decideCityMove,
  decideNight
} from './killer';

/** Чей сейчас ход и какую команду отдаёт бот этой стороны */
function nextMove(state: GameState): { role: PlayerRole; command: GameCommand } | null {
  if (state.phase === 'finished') return null;
  if (state.pendingQuestion) {
    return {
      role: 'killer',
      command: {
        type: 'killer:answer',
        questionId: state.pendingQuestion.id,
        answer: decideAnswer(state, state.pendingQuestion)
      }
    };
  }
  if (state.allyGroupChosen === false) {
    return { role: 'killer', command: { type: 'killer:chooseAlly', group: chooseAllyGroup(state)! } };
  }
  if (state.phase === 'night') return { role: 'killer', command: decideNight(state) };
  if (state.phase === 'city' && state.city?.stage === 'killer') {
    if (state.city.emptyGroupNotice) {
      return {
        role: 'killer',
        command: { type: 'city:chooseGroup', group: chooseReplacementGroup(state) as never }
      };
    }
    return { role: 'killer', command: decideCityMove(state) };
  }
  const command = decideDetective(state);
  return command ? { role: 'detective', command } : null;
}

/** Бот против бота до конца партии; на каждом шаге — проверка, что ход принят */
function playOut(id: string, onStep?: (state: GameState) => void): GameState {
  let state = createGame(id);
  for (let step = 0; step < 600; step++) {
    const move = nextMove(state);
    if (!move) break;
    const result = applyCommand(state, move.role, move.command);
    if (!result.ok) {
      throw new Error(`${move.role} ${move.command.type} отклонён в фазе ${state.phase}: ${result.error}`);
    }
    state = result.state;
    onStep?.(state);
  }
  return state;
}

describe('бот-детектив', () => {
  it('каждый его ход принимается движком, и партия доходит до конца', () => {
    let detectiveWins = 0;
    const games = 40;
    for (let i = 0; i < games; i++) {
      const state = playOut('det-bot-' + i);
      expect(state.phase).toBe('finished');
      if (state.winner === 'detective') detectiveWins++;
    }
    // не проверка силы, а ориентир для настройки
    console.log(`бот-детектив против бота-убийцы: ${detectiveWins}/${games}`);
  });

  it('настоящий убийца и его помощники никогда не выпадают из гипотез', () => {
    for (let i = 0; i < 25; i++) {
      playOut('det-sound-' + i, state => {
        if (state.allyGroupChosen === false) return;
        const truth = consistentHypotheses(state).some(
          h => h.killerId === state.killer.citizenId && h.allyGroup === state.killer.allyGroup
        );
        expect(truth).toBe(true);
      });
    }
  });

  it('вычислив убийцу, проверяет мотив жетоном участка, а не стоит без дела', () => {
    let checked = 0;
    for (let i = 0; i < 60 && checked < 8; i++) {
      // первый день после первого убийства
      let day: GameState | null = null;
      playOut('det-token-' + i, s => {
        if (!day && s.phase === 'day' && s.victims.length === 1 && !s.pendingQuestion) day = structuredClone(s);
      });
      if (!day) continue;
      const state: GameState = day;
      const police = state.buildings.find(b => b.type === 'police');
      if (!police) continue;
      const car = { x: police.districtX, y: police.districtY };

      // все, кроме убийцы, оправданы честными ответами жетонов — подозреваемый один
      state.policeAnswers = state.citizens
        .filter(c => c.id !== state.killer.citizenId)
        .map(c => ({ citizenId: c.id, canKill: true, turnNumber: state.turnNumber }));
      state.answers = [];
      state.policeTokens = [];
      state.detective = car;
      state.turn = { movesLeft: 0, abilitiesLeft: 2, questionedDistrict: null, questionedCitizenIds: [], usedBuildingIds: [] };

      const open = motiveScores(state).filter(s => s.consistent).map(s => s.id);
      if (open.length < 2) continue;
      // есть ли рядом житель, ответ о котором разделит оставшиеся мотивы
      const splits = getNeighbors(car.x, car.y)
        .flatMap(n => aliveCitizensIn(state.positions, n.x, n.y))
        .some(p => {
          const c = state.citizens.find(x => x.id === p.citizenId)!;
          const allowed = open.filter(id => getMotive(id)!.canKill({ victim: c, victimPosition: p, state }));
          return allowed.length > 0 && allowed.length < open.length;
        });
      if (!splits) continue;

      const command = decideDetective(state);
      expect(command?.type).toBe('detective:useBuilding');
      if (command?.type === 'detective:useBuilding') expect(command.payload.kind).toBe('police');
      checked++;
    }
    expect(checked).toBeGreaterThan(0);
  });

  it('настоящий мотив всегда среди тех, что не противоречат убийствам', () => {
    for (let i = 0; i < 25; i++) {
      playOut('det-motive-' + i, state => {
        const own = motiveScores(state).find(s => s.id === state.killer.motiveId)!;
        expect(own.consistent).toBe(true);
      });
    }
  });
});

describe('бот-убийца глазами детектива', () => {
  /** Уверенность детектива в настоящем мотиве наутро после этой жертвы */
  function exposureAfter(state: GameState, victimId: number): number {
    const next = structuredClone(state);
    const pos = next.positions.find(p => p.citizenId === victimId)!;
    const population = aliveCitizensIn(next.positions, pos.districtX, pos.districtY).length;
    next.victims.push({
      citizenId: victimId,
      districtX: pos.districtX,
      districtY: pos.districtY,
      turnNumber: next.turnNumber,
      wasScared: pos.isScared,
      carAt: next.detective ? { ...next.detective } : null,
      populationAtKill: population
    });
    pos.isDead = true;
    next.killsCount += 1;
    next.lastCrimeDistrict = { x: pos.districtX, y: pos.districtY };
    next.detective = { x: pos.districtX, y: pos.districtY };
    return motiveProbabilities(next).get(state.killer.motiveId) ?? 0;
  }

  it('выбирает жертв, после которых мотив читается хуже, чем после случайной', () => {
    let chosen = 0;
    let average = 0;
    let nights = 0;
    for (let i = 0; i < 30; i++) {
      const nightStates: GameState[] = [];
      playOut('killer-exposure-' + i, s => {
        if (s.phase === 'night' && s.victims.length >= 2 && s.allyGroupChosen !== false) nightStates.push(structuredClone(s));
      });
      for (const state of nightStates) {
        const targets = getValidKillTargets(state);
        if (targets.length < 3) continue;
        const pick = decideNight(state).killId;
        if (pick === null) continue;
        chosen += exposureAfter(state, pick);
        average += targets.reduce((s, id) => s + exposureAfter(state, id), 0) / targets.length;
        nights++;
      }
    }
    expect(nights).toBeGreaterThan(20);
    expect(chosen / nights).toBeLessThan(average / nights);
  });
});
