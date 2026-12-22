/** Названия районов 4×4, строка — ряд карты. Их видно на карте, в газете и в сводке */
export const DISTRICT_NAMES: string[][] = [
  ['Верхний карьер', 'Причалы', 'Латинский квартал', 'Северная коса'],
  ['Западный ряд', 'Биржа', 'Площадь Сената', 'Восточный ряд'],
  ['Фонарный квартал', 'Городской сад', 'Святая Клара', 'Речной вокзал'],
  ['Арена', 'Литейный', 'Университет', 'Старый город']
];

/** Координата в стиле «A1»: колонка — буква, ряд — число */
export function districtCode(x: number, y: number): string {
  return `${String.fromCharCode(65 + x)}${y + 1}`;
}

/** «Западный ряд · A2» — для фраз в сводке */
export function districtLabel(x: number, y: number): string {
  const name = DISTRICT_NAMES[y]?.[x];
  return name ? `${name} · ${districtCode(x, y)}` : districtCode(x, y);
}
