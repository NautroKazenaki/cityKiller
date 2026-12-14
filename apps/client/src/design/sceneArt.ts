import type { GamePhase } from '@citykiller/shared';

/**
 * Арт волны 2 (ART_BRIEF 5.5–5.7): карты города, ночные оверлеи, перебивки фаз.
 * Файлы подхватываются сборкой сами; чего нет — undefined, и код рисует прежнее.
 */
type Files = Record<string, string>;

const MAP_FILES = import.meta.glob('../assets/art/map/*.{png,jpg,jpeg,webp,avif}', {
  eager: true,
  query: '?url',
  import: 'default'
}) as Files;
const OVERLAY_FILES = import.meta.glob('../assets/art/overlay/*.{png,jpg,jpeg,webp,avif}', {
  eager: true,
  query: '?url',
  import: 'default'
}) as Files;
const PHASE_FILES = import.meta.glob('../assets/art/phase/*.{png,jpg,jpeg,webp,avif}', {
  eager: true,
  query: '?url',
  import: 'default'
}) as Files;

function pick(files: Files, name: string): string | undefined {
  return Object.entries(files).find(([p]) => new RegExp(`/${name}\\.[a-z]+$`, 'i').test(p))?.[1];
}

const MAPS = Object.entries(MAP_FILES)
  .sort(([a], [b]) => a.localeCompare(b, undefined, { numeric: true }))
  .map(([, url]) => url);

/**
 * Гравюра города для партии. Выбор по seed партии — у обоих игроков одна и та же карта;
 * сейчас карта одна, map-2/map-3 подхватятся сами, когда появятся.
 */
export function cityMapFor(seed: number): string | undefined {
  return MAPS.length > 0 ? MAPS[Math.abs(seed) % MAPS.length] : undefined;
}

/** Ночные оверлеи: чёрное = прозрачное, кладутся через screen */
export const OVERLAY = {
  blinds: pick(OVERLAY_FILES, 'blinds'),
  rain: pick(OVERLAY_FILES, 'rain')
} as const;

/** Картинка перебивки для фазы; setup и finished перебивки не получают */
export const PHASE_ART: Partial<Record<GamePhase, string | undefined>> = {
  night: pick(PHASE_FILES, 'night'),
  relocation: pick(PHASE_FILES, 'crime'),
  day: pick(PHASE_FILES, 'day'),
  city: pick(PHASE_FILES, 'city'),
  accusation: pick(PHASE_FILES, 'accusation')
};

const BUILDING_FILES = import.meta.glob('../assets/art/buildings/*.{png,jpg,jpeg,webp,avif}', {
  eager: true,
  query: '?url',
  import: 'default'
}) as Files;

/** Изометрический домик здания на карте (5.10); нет файла — остаётся латунная табличка. */
export function buildingArt(type: string): string | undefined {
  return pick(BUILDING_FILES, type);
}
