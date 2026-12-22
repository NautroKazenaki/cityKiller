import { createContext, useContext } from 'react';
import { LAYOUT } from '@/design/tokens';

/** Макет нарисован под 1600×900: под этот кадр и масштабируем */
const DESIGN_W = 1600;
const DESIGN_H = 900;
const MAX_SCALE = 1.5;
/** Ниже этого масштаба подписи не читаются: на низких окнах сжимаем карту, а не текст */
const READABLE_SCALE = 0.85;

/** Уже или ниже этого «стол» с тремя колонками не помещается — телефон и планшет */
const COMPACT_W = 1200;
const COMPACT_H = 560;

export interface StageInfo {
  /** Во сколько раз интерфейс увеличен относительно макета */
  scale: number;
  /** Компактная раскладка: одна колонка (или карта слева, панель справа) */
  compact: boolean;
  portrait: boolean;
  /** Размер сцены в её собственных пикселях */
  width: number;
  height: number;
  /** Дополнительный масштаб карты внутри сцены */
  mapScale: number;
}

export function computeStage(vw: number, vh: number): StageInfo {
  if (vw < COMPACT_W || vh < COMPACT_H) {
    const portrait = vh > vw;
    // карта в компактном виде — только город, без полосы рядов и нижнего ряда
    const map = portrait ? Math.min(vw, vh * 0.52) : Math.min(vh, vw * 0.52);
    return { scale: 1, compact: true, portrait, width: vw, height: vh, mapScale: map / LAYOUT.city };
  }
  const fit = Math.min(vw / DESIGN_W, vh / DESIGN_H);
  const scale = Math.min(MAX_SCALE, Math.max(fit, Math.min(READABLE_SCALE, vw / DESIGN_W)));
  const height = vh / scale;
  const mapScale = Math.min(1, (height - LAYOUT.topBar - LAYOUT.pad * 2) / LAYOUT.sheetHeight);
  return { scale, compact: false, portrait: false, width: vw / scale, height, mapScale };
}

export function currentStage(): StageInfo {
  if (typeof window === 'undefined') return computeStage(DESIGN_W, DESIGN_H);
  return computeStage(window.innerWidth, window.innerHeight);
}

export const StageContext = createContext<StageInfo | null>(null);

export function useStage(): StageInfo {
  return useContext(StageContext) ?? computeStage(DESIGN_W, DESIGN_H);
}
