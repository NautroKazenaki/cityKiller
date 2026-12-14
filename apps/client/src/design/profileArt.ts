/** Кабинет и рейтинг (ART_BRIEF 5.12): значок детектива и пробковая доска. Нет файла — undefined. */
const FILES = import.meta.glob('../assets/art/profile/*.{png,jpg,jpeg,webp,avif}', {
  eager: true,
  query: '?url',
  import: 'default'
}) as Record<string, string>;

function pick(name: string): string | undefined {
  return Object.entries(FILES).find(([p]) => new RegExp(`/${name}\\.[a-z]+$`, 'i').test(p))?.[1];
}

export const PROFILE_ART = {
  badge: pick('badge'),
  cork: pick('cork')
};
