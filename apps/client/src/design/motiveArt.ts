/**
 * Карточки мотивов в стиле pulp-обложки (ART_BRIEF 5.8): `src/assets/art/motives/<id>.webp`,
 * имя файла = id мотива из shared/motives.ts. Нет файла — undefined, карточка без картинки.
 */
const FILES = import.meta.glob('../assets/art/motives/*.{png,jpg,jpeg,webp,avif}', {
  eager: true,
  query: '?url',
  import: 'default'
}) as Record<string, string>;

const BY_ID = new Map<string, string>();
for (const [path, url] of Object.entries(FILES)) {
  const m = /\/([a-z-]+)\.[a-z]+$/i.exec(path);
  if (m) BY_ID.set(m[1], url);
}

export function motiveArt(motiveId: string): string | undefined {
  return BY_ID.get(motiveId);
}
