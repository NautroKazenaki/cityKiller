import type { Victim } from '@citykiller/shared';

/**
 * Фото мест преступлений (ART_BRIEF 5.3): `src/assets/art/crime/crime-1.webp` … —
 * подхватываются сборкой сами. Фото выбирается по порядковому номеру жертвы в деле,
 * поэтому у обоих игроков одно и то же убийство везде (газета, карта, пятый ряд,
 * досье) показано одним снимком. Нет файлов — undefined, компоненты рисуют прежнее.
 */
const PHOTOS = Object.entries(
  import.meta.glob('../assets/art/crime/*.{png,jpg,jpeg,webp,avif}', {
    eager: true,
    query: '?url',
    import: 'default'
  }) as Record<string, string>
)
  .sort(([a], [b]) => a.localeCompare(b, undefined, { numeric: true }))
  .map(([, url]) => url);

/** Снимок для n-й жертвы дела (с нуля) */
export function crimePhotoByIndex(index: number): string | undefined {
  return PHOTOS.length > 0 && index >= 0 ? PHOTOS[index % PHOTOS.length] : undefined;
}

/** Снимок для конкретной жертвы из списка жертв партии */
export function crimePhoto(victims: Victim[], victim: Victim): string | undefined {
  return crimePhotoByIndex(victims.findIndex(v => v.citizenId === victim.citizenId));
}
