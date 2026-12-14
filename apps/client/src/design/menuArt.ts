/**
 * Арт меню (ART_BRIEF 5.4): `src/assets/art/menu/` — ключевой арт и иллюстрации ролей.
 * Нет файла — undefined, меню рисует прежний стол и карточки без картинок.
 */
const FILES = import.meta.glob('../assets/art/menu/*.{png,jpg,jpeg,webp,avif}', {
  eager: true,
  query: '?url',
  import: 'default'
}) as Record<string, string>;

function art(name: string): string | undefined {
  return Object.entries(FILES).find(([p]) => new RegExp(`/${name}\\.[a-z]+$`, 'i').test(p))?.[1];
}

export const MENU_ART = {
  hero: art('hero'),
  detective: art('role-detective'),
  killer: art('role-killer')
} as const;
