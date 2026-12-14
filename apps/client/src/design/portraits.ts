/**
 * Портреты жителей. Файлы кладутся в `src/assets/art/portraits/` с именем по id жителя
 * (`p01.webp`, `p17.jpg`…) и подхватываются сборкой автоматически. Пока файла нет,
 * компонент Portrait рисует монограмму — интерфейс от этого не ломается.
 */
const FILES = import.meta.glob('../assets/art/portraits/*.{png,jpg,jpeg,webp,avif}', {
  eager: true,
  query: '?url',
  import: 'default'
}) as Record<string, string>;

const BY_ID = new Map<number, string>();
for (const [path, url] of Object.entries(FILES)) {
  const m = /p(\d+)\.[a-z]+$/i.exec(path);
  if (m) BY_ID.set(Number(m[1]), url);
}

export function portraitUrl(citizenId: number): string | undefined {
  return BY_ID.get(citizenId);
}

/** Силуэт «неизвестный» — `unknown.png` в той же папке */
export const UNKNOWN_PORTRAIT: string | undefined = Object.entries(FILES).find(([p]) =>
  /unknown\.[a-z]+$/i.test(p)
)?.[1];
