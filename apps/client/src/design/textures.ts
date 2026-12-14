/**
 * Фактуры «Дела на столе» (ART_BRIEF 5.1). Файлы лежат в `src/assets/art/textures/`
 * и подхватываются сборкой сами; если файла нет, каждый помощник возвращает прежнюю
 * заливку — интерфейс от этого не ломается.
 *
 * Исходники — `art-source/textures/`. Что сделано при оптимизации:
 *  - desk, leather, newsprint — бесшовные тайлы, просто ужаты;
 *  - paper-grain — из paper-tile: выровнен к белому, чтобы через multiply давать только
 *    волокна, а цвет бумаги оставался токеном P.paper;
 *  - paper-wear — лист обрезан, выровнен к белому (белое = нет износа), 8:9 как лист карты;
 *  - folder — белый фон вырезан в прозрачность.
 */
import type { CSSProperties } from 'react';

const FILES = import.meta.glob('../assets/art/textures/*.{png,jpg,jpeg,webp,avif}', {
  eager: true,
  query: '?url',
  import: 'default'
}) as Record<string, string>;

function tex(name: string): string | undefined {
  return Object.entries(FILES).find(([p]) => new RegExp(`/${name}\\.[a-z]+$`, 'i').test(p))?.[1];
}

export const TEX = {
  desk: tex('desk'),
  leather: tex('leather'),
  paperGrain: tex('paper-grain'),
  paperWear: tex('paper-wear'),
  folder: tex('folder'),
  newsprint: tex('newsprint')
} as const;

/** Прежний градиент стола — он же затемнение поверх ореха */
const DESK_TOP = 'oklch(0.2 0.012 55)';
const DESK_BOTTOM = 'oklch(0.155 0.011 55)';

/**
 * Стол: тёмный орех под приглушающим градиентом. Сам орех теплее и светлее токена P.desk,
 * поэтому сверху лежит прежний градиент стола на 55–70% — фактура видна, тон прежний.
 */
export function deskBackground(top = DESK_TOP, bottom = DESK_BOTTOM): string {
  const shade = `linear-gradient(180deg, ${withAlpha(top, 0.55)}, ${withAlpha(bottom, 0.72)})`;
  return TEX.desk
    ? `${shade}, url(${TEX.desk}) center / 720px repeat, ${bottom}`
    : `linear-gradient(180deg, ${top}, ${bottom})`;
}

/** Тёмная панель с фактурой кожи: кожа проступает на ~10%, как просит бриф */
export function leatherBackground(color = 'oklch(0.225 0.013 55)', show = 0.1): string {
  const veil = withAlpha(color, 1 - show);
  return TEX.leather
    ? `linear-gradient(${veil}, ${veil}), url(${TEX.leather}) center / 384px repeat, ${color}`
    : color;
}

/**
 * Стиль слоя «зерно бумаги» поверх светлого листа (absolute, inset 0).
 * С фактурой — волокна через multiply, без неё — прежний точечный растр.
 */
export function paperGrain(): CSSProperties {
  return TEX.paperGrain
    ? {
        opacity: 0.85,
        backgroundImage: `url(${TEX.paperGrain})`,
        backgroundSize: '384px',
        mixBlendMode: 'multiply'
      }
    : {
        opacity: 0.5,
        backgroundImage: 'radial-gradient(oklch(0.5 0.04 60 / .09) 0.5px, transparent 0.5px)',
        backgroundSize: '3px 3px'
      };
}

/** `oklch(L C H)` → `oklch(L C H / a)` */
function withAlpha(color: string, a: number): string {
  return color.replace(/\)\s*$/, ` / ${a})`);
}
