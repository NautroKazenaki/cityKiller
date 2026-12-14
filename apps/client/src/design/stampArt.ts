import type { CSSProperties } from 'react';

/**
 * Резиновый штамп (ART_BRIEF 5.9): рамка и фактура «плохо пропечатано».
 * Обе картинки — маски: важна только альфа, цвет задаёт код. Нет файлов — штамп рисуется рамкой CSS.
 */
const FILES = import.meta.glob('../assets/art/stamp/*.{png,jpg,jpeg,webp,avif}', {
  eager: true,
  query: '?url',
  import: 'default'
}) as Record<string, string>;

function pick(name: string): string | undefined {
  return Object.entries(FILES).find(([p]) => new RegExp(`/${name}\\.[a-z]+$`, 'i').test(p))?.[1];
}

export const STAMP = {
  frame: pick('stamp-frame'),
  grunge: pick('ink-grunge')
};

/** Маска «плохо пропечатано»: краска пропадает пятнами и царапинами */
export function inkGrunge(size = 260): CSSProperties {
  if (!STAMP.grunge) return {};
  const m = `url(${STAMP.grunge}) 0 0 / ${size}px ${size}px repeat`;
  return { WebkitMask: m, mask: m };
}
