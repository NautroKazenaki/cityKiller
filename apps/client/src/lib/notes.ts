import type { CitizenGroup, QuestionValue } from '@citykiller/shared';
import { ATTRS, EMPTY_FILTER, type SuspectFilter } from './deduction';

/**
 * Личные пометки детектива: вычеркнутые мотивы, ответы, которым он не верит, и
 * фильтр таблицы. Движок о них не знает, поэтому живут в браузере — и обязаны
 * пережить обновление страницы и выход в меню.
 */
export interface DetectiveNotes {
  crossedMotives: string[];
  ignoredAnswers: string[];
  suspectFilter: SuspectFilter;
}

const KEY_PREFIX = 'citykiller-notes-';

function list<T>(value: unknown): T[] {
  return Array.isArray(value) ? (value as T[]) : [];
}

export function loadNotes(gameId: string): DetectiveNotes {
  const empty: DetectiveNotes = { crossedMotives: [], ignoredAnswers: [], suspectFilter: EMPTY_FILTER };
  try {
    const raw = localStorage.getItem(KEY_PREFIX + gameId);
    if (!raw) return empty;
    const saved = JSON.parse(raw) as Partial<DetectiveNotes>;
    const filter: SuspectFilter = { ...EMPTY_FILTER, group: list<CitizenGroup>(saved.suspectFilter?.group) };
    for (const a of ATTRS) filter[a] = list<QuestionValue>(saved.suspectFilter?.[a]);
    return {
      crossedMotives: list<string>(saved.crossedMotives),
      ignoredAnswers: list<string>(saved.ignoredAnswers),
      suspectFilter: filter
    };
  } catch {
    // недоступное хранилище или битая запись — начинаем с чистого листа
    return empty;
  }
}

export function saveNotes(gameId: string, notes: DetectiveNotes): void {
  try {
    localStorage.setItem(KEY_PREFIX + gameId, JSON.stringify(notes));
  } catch {
    // приватный режим — пометки проживут до обновления страницы
  }
}

export function dropNotes(gameId: string): void {
  try {
    localStorage.removeItem(KEY_PREFIX + gameId);
  } catch {
    // приватный режим — и удалять нечего
  }
}
