/**
 * Реквизит стола (ART_BRIEF 5.11): `src/assets/art/props/<name>.webp`, фон вырезан,
 * мягкая тень сохранена в альфе. Нет файла — undefined, остаётся прежний вектор/CSS.
 */
const FILES = import.meta.glob('../assets/art/props/*.{png,jpg,jpeg,webp,avif}', {
  eager: true,
  query: '?url',
  import: 'default'
}) as Record<string, string>;

function pick(name: string): string | undefined {
  return Object.entries(FILES).find(([p]) => new RegExp(`/${name}\\.[a-z]+$`, 'i').test(p))?.[1];
}

export const PROPS = {
  car: pick('car'),
  lamp: pick('lamp'),
  ashtray: pick('ashtray'),
  cup: pick('cup'),
  pen: pick('pen'),
  paperclip: pick('paperclip'),
  pushpin: pick('pushpin'),
  tape: pick('tape')
};
