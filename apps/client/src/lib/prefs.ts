import { useSyncExternalStore } from 'react';

/**
 * Настройки отображения, которые живут между партиями (localStorage).
 * Звук хранится отдельно — в lib/sound.ts.
 */
const STORAGE_KEY = 'ck-prefs';

interface Prefs {
  /** Кинематографичные перебивки при смене фазы (ART_BRIEF 2.3) */
  phaseCuts: boolean;
}

function load(): Prefs {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<Prefs>;
      return { phaseCuts: parsed.phaseCuts ?? true };
    }
  } catch {
    /* повреждённая запись — значения по умолчанию */
  }
  return { phaseCuts: true };
}

let prefs = load();
const listeners = new Set<() => void>();

function emit() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(prefs));
  } catch {
    /* приватный режим */
  }
  listeners.forEach(l => l());
}

export function getPrefs(): Prefs {
  return prefs;
}

export function togglePhaseCuts() {
  prefs = { ...prefs, phaseCuts: !prefs.phaseCuts };
  emit();
}

export function usePrefs(): Prefs {
  return useSyncExternalStore(
    cb => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    () => prefs
  );
}

/** Правило 09: при prefers-reduced-motion кинематографичных вставок нет */
export function prefersReducedMotion(): boolean {
  return typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}
