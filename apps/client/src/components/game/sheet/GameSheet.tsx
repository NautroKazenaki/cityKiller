import { useMemo, type KeyboardEvent } from 'react';
import type { Building, Citizen, CitizenPosition, PoliceToken, Victim } from '@citykiller/shared';
import { KILLS_TO_WIN } from '@citykiller/shared';
import { FONT, LAYOUT, P, SHADOW } from '@/design/tokens';
import { generateCityIn, seedFromId } from '@/design/cityArt';
import { GROUP_CHIT, groupRing } from '@/design/city';
import { GROUP_LABELS, HEIGHT_SHORT } from '@/lib/labels';
import { DistrictCell } from './DistrictCell';
import { DetectiveCar } from './DetectiveCar';
import { useChitFlip } from './useChitFlip';
import type { ChitMarker } from './Chit';
import { TEX, paperGrain } from '@/design/textures';
import { crimePhoto, crimePhotoByIndex } from '@/design/crime';
import { OVERLAY, cityMapFor } from '@/design/sceneArt';
import { PROPS } from '@/design/propsArt';
import { useStage } from '@/hooks/useStage';

export interface GameSheetProps {
  gameId: string;
  citizens: Citizen[];
  positions: CitizenPosition[];
  buildings: Building[];
  detective: { x: number; y: number } | null;
  policeTokens: PoliceToken[];
  victims: Victim[];
  availableDistricts?: Array<{ x: number; y: number }>;
  selectedDistrict?: { x: number; y: number } | null;
  onDistrictClick?: (x: number, y: number) => void;
  /** Можно ли открывать любой район; иначе с клавиатуры доступны только подсвеченные */
  browseDistricts?: boolean;
  selectableCitizenIds?: number[];
  /** Жители, выбранные для текущего перемещения */
  pendingCitizenIds?: number[];
  /** Ночные метки убийцы */
  markers?: Record<number, ChitMarker>;
  /** Ночь: холодный слой над картой, акцент уходит в кровавый */
  night?: boolean;
  /** Капли дождя на стекле над картой; по умолчанию — вместе с ночью */
  rain?: boolean;
  /** Признаки на всех жетонах сразу (Alt или кнопка в шапке) */
  revealTraits?: boolean;
  onCitizenClick?: (citizenId: number) => void;
  /** Клик по жителю вне режима выбора — открыть досье */
  onCitizenInspect?: (citizenId: number) => void;
}

const PHASE_RULES = [
  {
    n: '1',
    text: 'Ночь: два испуга, одна жертва',
    bd: 'oklch(0.5 0.12 300)',
    bg: 'oklch(0.86 0.04 300)',
    numFg: 'oklch(0.35 0.1 300)'
  },
  {
    n: '2',
    text: 'Утро: расселить место убийства',
    bd: 'oklch(0.45 0.1 27)',
    bg: 'oklch(0.88 0.035 40)',
    numFg: 'oklch(0.4 0.1 30)'
  },
  {
    n: '3',
    text: 'День: 2 переезда, 2 возможности',
    bd: 'oklch(0.55 0.12 78)',
    bg: 'oklch(0.88 0.06 82)',
    numFg: 'oklch(0.4 0.1 72)'
  },
  {
    n: '4',
    text: 'Город: каждый двигает группу',
    bd: 'oklch(0.5 0.08 150)',
    bg: 'oklch(0.88 0.04 150)',
    numFg: 'oklch(0.36 0.08 150)'
  }
];

const ARROWS: Record<string, [number, number]> = {
  ArrowLeft: [-1, 0],
  ArrowRight: [1, 0],
  ArrowUp: [0, -1],
  ArrowDown: [0, 1]
};

/** Стрелки ходят по районам, как по шахматной доске: один Tab — вся карта */
function moveDistrictFocus(e: KeyboardEvent<HTMLDivElement>) {
  const step = ARROWS[e.key];
  const from = (e.target as HTMLElement).dataset.district;
  if (!step || !from) return;
  e.preventDefault();
  let [x, y] = from.split('-').map(Number);
  // недоступные районы перешагиваем
  for (;;) {
    x += step[0];
    y += step[1];
    if (x < 0 || y < 0 || x > 3 || y > 3) return;
    const next = e.currentTarget.querySelector<HTMLElement>(`[data-district="${x}-${y}"]`);
    if (next) {
      next.focus();
      return;
    }
  }
}

const ROW_MARKS = [
  { n: '1', flex: '690 0 0', bg: 'oklch(0.87 0.028 82)' },
  { n: '2', flex: '690 0 0', bg: 'oklch(0.9 0.024 84)' },
  { n: '3', flex: '690 0 0', bg: 'oklch(0.87 0.028 82)' },
  { n: '4', flex: '690 0 0', bg: 'oklch(0.9 0.024 84)' },
  { n: '5', flex: '480 0 0', bg: 'oklch(0.82 0.035 80)' }
];

const ROMAN = ['I', 'II', 'III', 'IV', 'V · ФИНАЛ'];
/** Ширина карточки жертвы в нижнем ряду */
const VICTIM_W = 80;

/**
 * Игровой лист: 690 город + 30 полоса рядов по ширине, 690 город + 120 пятый ряд по высоте.
 * Единственный светлый объект на экране и единственная кликабельная поверхность игры.
 * В компактной раскладке остаётся только город: ряды и порядок хода там не поместить.
 */
export function GameSheet({
  gameId,
  citizens,
  positions,
  buildings,
  detective,
  policeTokens,
  victims,
  availableDistricts = [],
  selectedDistrict = null,
  onDistrictClick,
  browseDistricts = true,
  selectableCitizenIds = [],
  pendingCitizenIds = [],
  markers = {},
  night = false,
  rain = night,
  revealTraits = false,
  onCitizenClick,
  onCitizenInspect
}: GameSheetProps) {
  const { compact, mapScale } = useStage();
  const sheetW = compact ? LAYOUT.city : LAYOUT.sheet;
  const sheetH = compact ? LAYOUT.city : LAYOUT.sheetHeight;
  const art = useMemo(() => generateCityIn(1000, 1000, seedFromId(gameId), 17), [gameId]);
  const mapArt = cityMapFor(seedFromId(gameId));
  const tokenIds = policeTokens.map(t => t.citizenId);
  const registerChit = useChitFlip(positions);
  const carOnCrime =
    !!detective && victims.some(v => v.districtX === detective.x && v.districtY === detective.y);

  const cells: Array<{ x: number; y: number }> = [];
  for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) cells.push({ x, y });
  const isAvailable = (x: number, y: number) => availableDistricts.some(d => d.x === x && d.y === y);
  const canFocus = (x: number, y: number) => !!onDistrictClick && (browseDistricts || isAvailable(x, y));
  const start = selectedDistrict ?? detective ?? { x: 0, y: 0 };

  // с клавиатуры карта начинается с выбранного района, а без него — с машины
  const entry = cells.find(c => canFocus(c.x, c.y) && c.x === start.x && c.y === start.y)
    ?? cells.find(c => canFocus(c.x, c.y));

  return (
    <div style={{ width: sheetW * mapScale, height: sheetH * mapScale, flexShrink: 0 }}>
    <div
      style={{
        position: 'relative',
        width: sheetW,
        height: sheetH,
        transform: mapScale === 1 ? undefined : `scale(${mapScale})`,
        transformOrigin: '0 0',
        background: P.paper,
        borderRadius: 2,
        boxShadow: SHADOW.sheet,
        overflow: 'hidden'
      }}
    >
      {/* зернистость бумаги */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          pointerEvents: 'none',
          zIndex: 6,
          ...paperGrain()
        }}
      />
      {/* пятна и износ */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          pointerEvents: 'none',
          zIndex: 6,
          ...(TEX.paperWear
            ? {
                // лист износа выровнен к белому: multiply оставляет только кольцо от чашки,
                // сгибы и пожелтевшие края, цвет бумаги остаётся токеном
                background: `url(${TEX.paperWear}) center / 100% 100% no-repeat`,
                mixBlendMode: 'multiply',
                opacity: 0.8
              }
            : {
                background:
                  'radial-gradient(circle 90px at 88% 8%, oklch(0.72 0.06 65 / .16), transparent 70%), radial-gradient(circle 60px at 12% 62%, oklch(0.7 0.05 60 / .13), transparent 70%), radial-gradient(ellipse 120% 60% at 50% 120%, oklch(0.45 0.03 60 / .12), transparent 70%)'
              })
        }}
      />

      {/* ---- ГОРОД ---- */}
      <div style={{ position: 'absolute', left: 0, top: 0, width: LAYOUT.city, height: LAYOUT.city }}>
        {/* слой 1: арт города — гравюра (ART_BRIEF 5.5), без неё процедурный вектор */}
        {mapArt ? (
          <img
            src={mapArt}
            alt=""
            draggable={false}
            style={{
              position: 'absolute',
              inset: 0,
              width: '100%',
              height: '100%',
              display: 'block',
              objectFit: 'cover',
              // гравюру приглушаем к бумаге листа: жетоны и таблички должны читаться поверх
              filter: 'sepia(.3) saturate(.75) contrast(.88) brightness(1.06)'
            }}
          />
        ) : (
        <svg
          viewBox="0 0 1000 1000"
          preserveAspectRatio="none"
          style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', display: 'block' }}
        >
          <rect x="0" y="0" width="1000" height="1000" fill="oklch(0.80 0.038 78)" />
          {art.blocks.map((b, i) => (
            <rect key={`b${i}`} x={b.x} y={b.y} width={b.w} height={b.h} fill="oklch(0.948 0.016 88)" />
          ))}
          <polygon
            points="0,0 1000,0 1000,54 830,92 650,66 470,104 300,80 140,128 0,146"
            fill="oklch(0.855 0.028 226)"
          />
          <polygon points="1000,392 1000,474 648,1000 516,1000" fill="oklch(0.855 0.028 226)" />
          <rect x="516" y="470" width="196" height="176" rx="6" fill="oklch(0.865 0.038 132)" />
          <rect x="112" y="702" width="158" height="126" rx="6" fill="oklch(0.865 0.038 132)" />
          <ellipse
            cx="180"
            cy="880"
            rx="56"
            ry="38"
            fill="none"
            stroke="oklch(0.74 0.03 78)"
            strokeWidth={9}
          />
          <circle cx="606" cy="306" r="26" fill="none" stroke="oklch(0.80 0.038 78)" strokeWidth={14} />
          {art.buildings.map((u, i) => (
            <rect key={`u${i}`} x={u.x} y={u.y} width={u.w} height={u.h} fill="oklch(0.862 0.026 80)" />
          ))}
        </svg>
        )}
        {/* светлая вуаль бумаги поверх гравюры: кварталы уходят на второй план */}
        {mapArt && (
          <div
            aria-hidden
            style={{
              position: 'absolute',
              inset: 0,
              pointerEvents: 'none',
              background: 'oklch(0.93 0.02 85 / .32)'
            }}
          />
        )}

        {/* ночной слой: холодный полумрак наезжает на бумагу за 900 мс */}
        <div
          style={{
            position: 'absolute',
            inset: 0,
            zIndex: 2,
            pointerEvents: 'none',
            opacity: night ? 1 : 0,
            transition: 'opacity .9s ease-in-out',
            background:
              'linear-gradient(180deg, oklch(0.3 0.06 285 / .82), oklch(0.24 0.05 285 / .88))'
          }}
        />

        {/* дождь на стекле над картой: капли светятся через screen, чёрное прозрачно */}
        {OVERLAY.rain && (
          <div
            aria-hidden
            style={{
              position: 'absolute',
              inset: 0,
              zIndex: 7,
              pointerEvents: 'none',
              background: `url(${OVERLAY.rain}) center / cover no-repeat`,
              mixBlendMode: 'screen',
              opacity: rain ? 0.42 : 0,
              transition: 'opacity 1.4s ease-in-out'
            }}
          />
        )}

        {/* слой 2: высечка районов */}
        <svg
          viewBox="0 0 690 690"
          style={{
            position: 'absolute',
            inset: 0,
            width: '100%',
            height: '100%',
            display: 'block',
            zIndex: 3,
            pointerEvents: 'none'
          }}
        >
          <g
            stroke={night ? 'oklch(0.62 0.05 285)' : 'oklch(0.3 0.02 60)'}
            strokeWidth={1.5}
            strokeDasharray="9 6"
            opacity={night ? 0.55 : 0.72}
          >
            <line x1="172.5" y1="0" x2="172.5" y2="690" />
            <line x1="345" y1="0" x2="345" y2="690" />
            <line x1="517.5" y1="0" x2="517.5" y2="690" />
            <line x1="0" y1="172.5" x2="690" y2="172.5" />
            <line x1="0" y1="345" x2="690" y2="345" />
            <line x1="0" y1="517.5" x2="690" y2="517.5" />
          </g>
          <line
            x1="345"
            y1="0"
            x2="345"
            y2="690"
            stroke={night ? 'oklch(0.58 0.05 285)' : 'oklch(0.28 0.02 60)'}
            strokeWidth={3}
          />
          <line
            x1="0"
            y1="345"
            x2="690"
            y2="345"
            stroke={night ? 'oklch(0.58 0.05 285)' : 'oklch(0.28 0.02 60)'}
            strokeWidth={3}
          />
          <rect
            x="3"
            y="3"
            width="684"
            height="684"
            fill="none"
            stroke={night ? 'oklch(0.52 0.05 285)' : 'oklch(0.24 0.02 60)'}
            strokeWidth={6}
          />
        </svg>

        {/* слой 3: интерактив */}
        <div
          role="group"
          aria-label="Карта города, 16 районов. Между районами — стрелки"
          onKeyDown={moveDistrictFocus}
          style={{
            position: 'absolute',
            inset: 0,
            zIndex: 5,
            display: 'grid',
            gridTemplateColumns: 'repeat(4,1fr)',
            gridTemplateRows: 'repeat(4,1fr)'
          }}
        >
          {cells.map(({ x, y }) => (
            <DistrictCell
              key={`${x}-${y}`}
              x={x}
              y={y}
              citizens={citizens}
              positions={positions}
              building={buildings.find(b => b.districtX === x && b.districtY === y)}
              hasCar={detective?.x === x && detective?.y === y}
              crime={victims.find(v => v.districtX === x && v.districtY === y)}
              crimePhoto={(() => {
                const v = victims.find(c => c.districtX === x && c.districtY === y);
                return v ? crimePhoto(victims, v) : undefined;
              })()}
              selected={selectedDistrict?.x === x && selectedDistrict?.y === y}
              available={isAvailable(x, y)}
              focusable={canFocus(x, y)}
              tabStop={entry?.x === x && entry?.y === y}
              policeTokenIds={tokenIds}
              selectableCitizenIds={selectableCitizenIds}
              pendingCitizenIds={pendingCitizenIds}
              markers={markers}
              night={night}
              revealTraits={revealTraits}
              registerChit={registerChit}
              onDistrictClick={onDistrictClick ? () => onDistrictClick(x, y) : undefined}
              onCitizenClick={onCitizenClick}
              onCitizenInspect={onCitizenInspect}
            />
          ))}
        </div>

        {/* фишка детектива едет над сеткой районов */}
        <DetectiveCar
          district={detective}
          withCrime={carOnCrime}
          withBuilding={buildings.some(b => b.districtX === detective?.x && b.districtY === detective?.y)}
        />
      </div>

      {/* ---- ПОЛОСА НОМЕРОВ РЯДОВ ---- */}
      {!compact && (
      <div
        style={{
          position: 'absolute',
          right: 0,
          top: 0,
          width: LAYOUT.rowStrip,
          height: LAYOUT.sheetHeight,
          display: 'flex',
          flexDirection: 'column',
          borderLeft: '1px solid oklch(0.55 0.03 60 / .45)'
        }}
      >
        {ROW_MARKS.map(r => (
          <div
            key={r.n}
            style={{
              flex: r.flex,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              background: r.bg,
              borderBottom: '1px solid oklch(0.6 0.03 60 / .35)'
            }}
          >
            <span
              style={{
                fontFamily: FONT.display,
                fontSize: 20,
                fontWeight: 800,
                color: 'oklch(0.4 0.03 60)'
              }}
            >
              {r.n}
            </span>
          </div>
        ))}
      </div>
      )}

      {/* ---- ПЯТЫЙ РЯД ---- */}
      {!compact && (
      <div
        style={{
          position: 'absolute',
          left: 0,
          bottom: 0,
          width: LAYOUT.city,
          height: LAYOUT.fifthRow,
          borderTop: '6px solid oklch(0.24 0.02 60)',
          boxSizing: 'border-box',
          display: 'flex'
        }}
      >
        {/* трек мест преступлений */}
        <div style={{ flex: 1, minWidth: 0, padding: '5px 9px', boxSizing: 'border-box' }}>
          <div
            style={{
              fontFamily: FONT.mono,
              fontSize: 11,
              letterSpacing: '0.06em',
              lineHeight: '14px',
              color: 'oklch(0.42 0.03 50)',
              marginBottom: 3
            }}
          >
            МЕСТА ПРЕСТУПЛЕНИЙ · ПЯТОЕ ЗАКРЫВАЕТ ДЕЛО
          </div>
          <div style={{ display: 'flex', gap: 6, position: 'relative' }}>
            {/* карточки жертв приколоты к листу красными кнопками */}
            {PROPS.pushpin &&
              victims.slice(0, KILLS_TO_WIN).map((v, i) => (
                <img
                  key={`pin-${v.citizenId}`}
                  src={PROPS.pushpin}
                  alt=""
                  aria-hidden
                  draggable={false}
                  style={{
                    position: 'absolute',
                    zIndex: 2,
                    // в левом углу: по центру карточки подпись «НОЧЬ N»
                    top: -6,
                    left: i * (VICTIM_W + 6) + 1,
                    width: 15,
                    height: 'auto',
                    transform: `rotate(${i % 2 === 0 ? -6 : 8}deg)`,
                    filter: 'drop-shadow(1px 2px 1px rgba(0,0,0,.35))',
                    pointerEvents: 'none'
                  }}
                />
              ))}
            {Array.from({ length: KILLS_TO_WIN }, (_, i) => {
              const victim = victims[i];
              const citizen = victim ? citizens.find(c => c.id === victim.citizenId) : undefined;
              const last = i === KILLS_TO_WIN - 1;
              return (
                <div
                  key={i}
                  title={
                    citizen
                      ? `${citizen.job}, ${GROUP_LABELS[citizen.group]} · ночь ${victim!.turnNumber}`
                      : undefined
                  }
                  style={{
                    width: VICTIM_W,
                    height: 86,
                    borderRadius: 1,
                    border: citizen
                      ? '1px solid oklch(0.45 0.1 27)'
                      : last
                        ? '1px dashed oklch(0.45 0.1 27 / .7)'
                        : '1px dashed oklch(0.5 0.03 55 / .55)',
                    // снимок места проступает сквозь карточку, как выцветший отпечаток
                    background: citizen
                      ? crimePhotoByIndex(i)
                        ? `linear-gradient(oklch(0.88 0.035 40 / .76), oklch(0.88 0.035 40 / .88)), url(${crimePhotoByIndex(i)}) center / cover, oklch(0.88 0.035 40)`
                        : 'oklch(0.88 0.035 40)'
                      : last
                        ? 'oklch(0.88 0.02 40 / .4)'
                        : 'transparent',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 1,
                    paddingTop: citizen ? 5 : 0,
                    boxSizing: 'border-box',
                    position: 'relative',
                    overflow: 'hidden'
                  }}
                >
                  {citizen && (
                    <div
                      style={{
                        position: 'absolute',
                        top: 0,
                        left: 0,
                        right: 0,
                        height: 5,
                        background: groupRing(citizen.group)
                      }}
                    />
                  )}
                  <span
                    style={{
                      fontFamily: FONT.mono,
                      fontSize: 11,
                      lineHeight: 1.2,
                      letterSpacing: '0.04em',
                      color: citizen || last ? 'oklch(0.45 0.1 30)' : 'oklch(0.55 0.03 55)'
                    }}
                  >
                    {citizen ? `НОЧЬ ${victim!.turnNumber}` : ROMAN[i]}
                  </span>
                  {citizen && (
                    <>
                      <span
                        style={{
                          fontSize: 11.5,
                          fontWeight: 600,
                          color: 'oklch(0.3 0.04 40)',
                          textAlign: 'center',
                          lineHeight: 1.1,
                          padding: '0 3px'
                        }}
                      >
                        {citizen.job}
                      </span>
                      <span
                        style={{
                          fontFamily: FONT.mono,
                          fontSize: 11,
                          fontWeight: 600,
                          color: 'oklch(0.34 0.03 45)',
                          textAlign: 'center',
                          lineHeight: 1.2
                        }}
                      >
                        {GROUP_CHIT[citizen.group]}
                      </span>
                      <span
                        style={{
                          fontFamily: FONT.mono,
                          fontSize: 11,
                          letterSpacing: '-0.03em',
                          color: 'oklch(0.4 0.03 45)',
                          textAlign: 'center',
                          whiteSpace: 'nowrap',
                          lineHeight: 1.2
                        }}
                      >
                        {citizen.sex === 'male' ? '♂' : '♀'}{citizen.age} {citizen.size}{' '}
                        {HEIGHT_SHORT[citizen.height]}
                      </span>
                      {/* был ли запуган — прямая улика против мотива «садист» */}
                      <span
                        style={{
                          fontFamily: FONT.mono,
                          fontSize: 10.5,
                          letterSpacing: '-0.02em',
                          lineHeight: 1.15,
                          whiteSpace: 'nowrap',
                          padding: '0 3px',
                          borderRadius: 2,
                          background: victim!.wasScared
                            ? 'oklch(0.62 0.13 300 / .3)'
                            : 'transparent',
                          border: victim!.wasScared
                            ? '1px solid oklch(0.5 0.12 300)'
                            : '1px solid oklch(0.6 0.02 55 / .5)',
                          color: victim!.wasScared
                            ? 'oklch(0.34 0.12 300)'
                            : 'oklch(0.5 0.02 55)'
                        }}
                      >
                        {victim!.wasScared ? 'ЗАПУГАН' : 'БЕЗ ИСПУГА'}
                      </span>
                    </>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* порядок хода */}
        <div
          style={{
            width: 238,
            flexShrink: 0,
            borderLeft: '1px dashed oklch(0.45 0.03 55 / .6)',
            padding: '5px 9px',
            boxSizing: 'border-box'
          }}
        >
          <div
            style={{
              fontFamily: FONT.mono,
              fontSize: 11,
              letterSpacing: '0.06em',
              lineHeight: '14px',
              color: 'oklch(0.42 0.03 50)',
              marginBottom: 4
            }}
          >
            ПОРЯДОК ХОДА
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
            {PHASE_RULES.map(pr => (
              <div key={pr.n} style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
                <span
                  style={{
                    width: 17,
                    height: 17,
                    borderRadius: 9999,
                    border: `1.5px solid ${pr.bd}`,
                    background: pr.bg,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontFamily: FONT.mono,
                    fontSize: 11,
                    fontWeight: 600,
                    color: pr.numFg,
                    flexShrink: 0
                  }}
                >
                  {pr.n}
                </span>
                <span style={{ fontSize: 12, lineHeight: 1.3, whiteSpace: 'nowrap', color: 'oklch(0.32 0.02 55)' }}>
                  {pr.text}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
      )}
    </div>
    </div>
  );
}
