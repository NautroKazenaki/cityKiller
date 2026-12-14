import type { CitizenGroup } from '@citykiller/shared';

/** Эмблемы групп — эмалевые значки (ART_BRIEF 5.13). Нет файла — undefined, остаётся текст и цвет кольца. */
const FILES = import.meta.glob('../assets/art/groups/*.{png,jpg,jpeg,webp,avif}', {
  eager: true,
  query: '?url',
  import: 'default'
}) as Record<string, string>;

export function groupArt(group: CitizenGroup): string | undefined {
  return Object.entries(FILES).find(([p]) => new RegExp(`/${group}\\.[a-z]+$`, 'i').test(p))?.[1];
}
