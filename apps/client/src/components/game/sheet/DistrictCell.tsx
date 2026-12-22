import type { Building, Citizen, CitizenPosition, Victim } from '@citykiller/shared';
import { FONT, P } from '@/design/tokens';
import { BUILDING_SHORT, buildingPath, districtTitle } from '@/design/city';
import { buildingArt } from '@/design/sceneArt';
import { BUILDING_LABELS, districtName } from '@/lib/labels';
import { Chit, type ChitMarker } from './Chit';
import { PROPS } from '@/design/propsArt';
import { useStage } from '@/hooks/useStage';

export interface DistrictCellProps {
  x: number;
  y: number;
  citizens: Citizen[];
  positions: CitizenPosition[];
  building?: Building;
  hasCar: boolean;
  crime?: Victim;
  /** Снимок места преступления для этой жертвы (design/crime) */
  crimePhoto?: string;
  selected: boolean;
  available: boolean;
  /** Район можно открыть с клавиатуры; tabStop — с него начинается обход карты */
  focusable: boolean;
  tabStop: boolean;
  policeTokenIds: number[];
  selectableCitizenIds: number[];
  /** Жители, выбранные для текущего перемещения */
  pendingCitizenIds: number[];
  /** Ночные метки убийцы: жертва, испуг, своя личность */
  markers: Record<number, ChitMarker>;
  night: boolean;
  /** Показать признаки на всех жетонах */
  revealTraits?: boolean;
  registerChit?: (citizenId: number, el: HTMLElement | null) => void;
  onDistrictClick?: () => void;
  onCitizenClick?: (citizenId: number) => void;
  /** Клик по жителю вне режима выбора — открыть досье */
  onCitizenInspect?: (citizenId: number) => void;
}

/** Размер жетона по числу жителей в районе: на телефоне крупнее, чтобы попасть пальцем */
const CHIT_SIZE = { desk: [58, 52, 52], compact: [78, 74, 56] };

/**
 * Район на игровом листе. Своего фона, рамки и радиуса не имеет — существует
 * за счёт сквозного арта, пунктирной высечки и таблички.
 */
export function DistrictCell({
  x,
  y,
  citizens,
  positions,
  building,
  hasCar,
  crime,
  crimePhoto,
  selected,
  available,
  focusable,
  tabStop,
  policeTokenIds,
  selectableCitizenIds,
  pendingCitizenIds,
  markers,
  night,
  revealTraits = false,
  registerChit,
  onDistrictClick,
  onCitizenClick,
  onCitizenInspect
}: DistrictCellProps) {
  const { compact } = useStage();
  const clickable = available || selected || !!onDistrictClick;
  const art = building ? buildingArt(building.type) : undefined;
  const here = positions.filter(p => p.districtX === x && p.districtY === y && !p.isDead);

  // ночью акцент меняется с золотого на кровавый, табличка уходит в холодный полумрак
  const accentWash = night ? 'oklch(0.58 0.16 27 / .2)' : 'oklch(0.72 0.12 78 / .16)';
  const accentHint = night ? 'oklch(0.58 0.16 27 / .1)' : 'oklch(0.72 0.12 78 / .07)';
  const accentFrame = night ? 'oklch(0.5 0.16 27)' : 'oklch(0.5 0.13 78)';

  const plateBg = selected ? accentFrame : night ? 'oklch(0.62 0.05 285 / .5)' : 'oklch(0.93 0.02 85 / .86)';
  const plateBd = selected
    ? night
      ? 'oklch(0.42 0.13 27)'
      : 'oklch(0.4 0.11 72)'
    : night
      ? 'oklch(0.72 0.05 285 / .5)'
      : 'oklch(0.4 0.03 60 / .45)';
  const plateFg = selected ? 'oklch(0.97 0.02 85)' : night ? 'oklch(0.94 0.02 285)' : P.paperInk;

  // рядом с местом преступления домик сжимается в значок у таблички — ей остаётся меньше места
  const plateSize = compact ? (building && crime ? 12 : 15) : 12;
  const chitSize = (compact ? CHIT_SIZE.compact : CHIT_SIZE.desk)[Math.min(here.length, 3) - 1];
  const about = [
    `${districtTitle(x, y)}, ${districtName(x, y)}`,
    `жителей ${here.length}`,
    building && BUILDING_LABELS[building.type],
    hasCar && 'машина детектива',
    crime && 'место преступления',
    available && 'можно выбрать'
  ].filter(Boolean);

  return (
    <div
      onClick={clickable ? onDistrictClick : undefined}
      style={{
        position: 'relative',
        padding: 7,
        boxSizing: 'border-box',
        cursor: available || selected ? 'pointer' : 'default',
        background: selected ? accentWash : available ? accentHint : 'transparent',
        boxShadow: selected ? `inset 0 0 0 3px ${accentFrame}` : 'none',
        transition: 'background .18s ease'
      }}
    >
      {/* невидимая кнопка на весь район: клавиатура и экранный диктор. Клик всплывает в район */}
      {focusable && (
        <button
          type="button"
          data-district={`${x}-${y}`}
          tabIndex={tabStop ? 0 : -1}
          aria-label={about.join(', ')}
          aria-pressed={selected}
          style={{
            position: 'absolute',
            inset: 0,
            padding: 0,
            border: 'none',
            background: 'transparent',
            cursor: 'inherit',
            outlineOffset: -4
          }}
        />
      )}

      {/* табличка района */}
      <div
        style={{
          position: 'relative',
          pointerEvents: 'none',
          display: 'inline-flex',
          alignItems: 'center',
          gap: 6,
          maxWidth: '100%',
          background: plateBg,
          border: `1px solid ${plateBd}`,
          borderRadius: 2,
          padding: '2.5px 6px'
        }}
      >
        <span
          style={{
            fontFamily: FONT.mono,
            fontSize: plateSize,
            lineHeight: 1.25,
            fontWeight: 600,
            letterSpacing: compact ? 0 : '0.02em',
            color: plateFg,
            whiteSpace: 'nowrap'
          }}
        >
          {districtTitle(x, y)}
        </span>
      </div>

      {/* здание — изометрический домик с подписью. Где было убийство, верхнюю полосу
          занимают фото и машина — там домик ужимается обратно в латунную табличку */}
      {building && art && !crime && (
        <div
          title={BUILDING_LABELS[building.type]}
          style={{
            position: 'absolute',
            right: 3,
            // под строкой таблички района: длинные названия не наезжают на домик
            top: compact ? 27 : 24,
            width: 58,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            pointerEvents: compact ? 'none' : 'auto'
          }}
        >
          <img
            src={art}
            alt=""
            draggable={false}
            style={{
              width: 58,
              height: 58,
              objectFit: 'contain',
              display: 'block',
              filter: night
                ? 'brightness(.72) saturate(.7) drop-shadow(0 2px 2px rgba(0,0,0,.45))'
                : 'sepia(.12) drop-shadow(0 2px 2px rgba(60,40,20,.35))',
              transition: 'filter 1.4s ease'
            }}
          />
          <span
            style={{
              marginTop: -3,
              fontFamily: FONT.mono,
              fontSize: compact ? 13 : 11,
              fontWeight: 600,
              letterSpacing: 0,
              lineHeight: 1,
              padding: '2px 4px',
              borderRadius: 2,
              background: 'oklch(0.34 0.02 60)',
              color: 'oklch(0.86 0.09 82)',
              boxShadow: '0 1px 3px rgba(0,0,0,.3)',
              whiteSpace: 'nowrap'
            }}
          >
            {BUILDING_SHORT[building.type]}
          </span>
        </div>
      )}
      {building && (!art || crime) && (
        <div
          title={BUILDING_LABELS[building.type]}
          style={{
            position: 'absolute',
            right: 5,
            top: 6,
            display: 'flex',
            alignItems: 'center',
            gap: 5,
            background: 'oklch(0.34 0.02 60)',
            borderRadius: 2,
            padding: art ? 2 : '3px 6px 3px 4px',
            boxShadow: '0 1px 0 oklch(0.6 0.03 65 / .45) inset, 0 2px 4px rgba(0,0,0,.3)'
          }}
        >
          {art ? (
            <img
              src={art}
              alt=""
              draggable={false}
              style={{ width: 20, height: 18, objectFit: 'contain', display: 'block', flexShrink: 0 }}
            />
          ) : (
          <svg
            viewBox="0 0 24 24"
            style={{ width: 13, height: 13, display: 'block', flexShrink: 0 }}
            fill="none"
            stroke="oklch(0.86 0.09 82)"
            strokeWidth={2}
            strokeLinecap="square"
          >
            <path d={buildingPath(building.type)} />
          </svg>
          )}
          {/* со значком подпись не нужна: рядом табличка района, места на оба слова нет */}
          {!art && (
            <span style={{ fontFamily: FONT.mono, fontSize: 11, color: 'oklch(0.86 0.09 82)' }}>
              {BUILDING_SHORT[building.type]}
            </span>
          )}
        </div>
      )}

      {/* угловые скобки доступности — единственная бесконечная анимация карты */}
      {available && !selected && (
        <svg
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          style={{
            position: 'absolute',
            inset: 5,
            width: 'calc(100% - 10px)',
            height: 'calc(100% - 10px)',
            pointerEvents: 'none',
            animation: 'ck-avail 1.9s ease-in-out infinite'
          }}
        >
          <g fill="none" stroke={night ? 'oklch(0.55 0.16 27)' : 'oklch(0.46 0.14 72)'} strokeWidth={4}>
            <path d="M0 14 L0 0 L14 0" />
            <path d="M86 0 L100 0 L100 14" />
            <path d="M100 86 L100 100 L86 100" />
            <path d="M14 100 L0 100 L0 86" />
          </g>
        </svg>
      )}

      {/* жетоны жителей — внизу района, по центру, максимум три */}
      <div
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          bottom: 10,
          display: 'flex',
          alignItems: 'flex-end',
          justifyContent: 'center',
          gap: here.length === 3 ? (compact ? 1 : 3) : 5,
          // пустое место между жетонами принадлежит району
          pointerEvents: 'none'
        }}
      >
        {here.map(pos => {
          const citizen = citizens.find(c => c.id === pos.citizenId);
          if (!citizen) return null;
          return (
            <Chit
              key={pos.citizenId}
              citizen={citizen}
              size={chitSize}
              dimmed={
                selectableCitizenIds.length > 0 &&
                !selectableCitizenIds.includes(pos.citizenId) &&
                !markers[pos.citizenId]
              }
              labelTop={compact && y === 3}
              scared={pos.isScared}
              token={policeTokenIds.includes(pos.citizenId)}
              selectable={selectableCitizenIds.includes(pos.citizenId)}
              pending={pendingCitizenIds.includes(pos.citizenId)}
              marker={markers[pos.citizenId] ?? null}
              reveal={revealTraits}
              register={el => registerChit?.(pos.citizenId, el)}
              onClick={() => onCitizenClick?.(pos.citizenId)}
              onInspect={onCitizenInspect ? () => onCitizenInspect(pos.citizenId) : undefined}
            />
          );
        })}
      </div>

      {/* карточка места преступления */}
      {crime && (
        <div
          style={{
            position: 'absolute',
            left: '50%',
            // верхняя полоса района, под табличкой: низ остаётся жетонам жителей,
            // иначе при расселении их закрывают карточка и машина
            top: 31,
            width: 84,
            height: 58,
            // машина встаёт справа от карточки (см. DetectiveCar), карточка сдвигается влево
            transform: `translateX(calc(-50% - ${hasCar ? 30 : 0}px)) rotate(${
              crime.turnNumber % 2 === 0 ? 3 : -4
            }deg)`,
            transition: 'transform .42s ease-in-out',
            background: crimePhoto ? 'oklch(0.96 0.01 85)' : 'oklch(0.9 0.024 82)',
            border: crimePhoto ? '1px solid oklch(0.62 0.02 60 / .7)' : '1px solid oklch(0.4 0.03 40)',
            borderRadius: 1,
            boxShadow: '0 6px 14px -4px rgba(0,0,0,.55)',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: crimePhoto ? 'flex-start' : 'center',
            padding: crimePhoto ? '3px 3px 0' : undefined,
            boxSizing: 'border-box',
            gap: crimePhoto ? 0 : 3,
            pointerEvents: 'none',
            // убийство: карточка проявляется на месте жетона, 600 мс
            animation: 'ck-crime .6s ease-out'
          }}
        >
          {crimePhoto ? (
            <>
              {/* фотокарточка с места: снимок в белом поле, сверху скрепка */}
              <img
                src={crimePhoto}
                alt=""
                draggable={false}
                style={{
                  width: '100%',
                  height: 40,
                  objectFit: 'cover',
                  display: 'block',
                  filter: 'sepia(.15) contrast(1.05)'
                }}
              />
              {PROPS.paperclip ? (
                <img
                  src={PROPS.paperclip}
                  alt=""
                  aria-hidden
                  draggable={false}
                  style={{
                    position: 'absolute',
                    top: -10,
                    left: 8,
                    width: 8,
                    height: 'auto',
                    transform: 'rotate(-8deg)',
                    filter: 'drop-shadow(0 1px 1px rgba(0,0,0,.35))'
                  }}
                />
              ) : (
              <svg
                viewBox="0 0 10 28"
                aria-hidden
                style={{
                  position: 'absolute',
                  top: -9,
                  left: 9,
                  width: 8,
                  height: 22,
                  transform: 'rotate(-10deg)',
                  overflow: 'visible'
                }}
                fill="none"
                stroke="oklch(0.6 0.01 250)"
                strokeWidth={1.4}
                strokeLinecap="round"
              >
                <path d="M3 25V7a2 2 0 014 0v16a3.5 3.5 0 01-7 0V4.5a4.5 4.5 0 019 0V22" />
              </svg>
              )}
              <span
                style={{
                  fontFamily: FONT.mono,
                  fontSize: 10.5,
                  fontWeight: 600,
                  lineHeight: '13px',
                  letterSpacing: '0.04em',
                  color: 'oklch(0.42 0.12 28)'
                }}
              >
                НОЧЬ {crime.turnNumber}
              </span>
            </>
          ) : (
          <>
          <div
            style={{
              width: '100%',
              height: 5,
              background:
                'repeating-linear-gradient(90deg, oklch(0.58 0.16 27) 0 7px, oklch(0.9 0.024 82) 7px 14px)',
              position: 'absolute',
              top: 0
            }}
          />
          <svg
            viewBox="0 0 24 24"
            style={{ width: 17, height: 17, marginTop: 4 }}
            fill="none"
            stroke="oklch(0.42 0.14 27)"
            strokeWidth={1.8}
          >
            <circle cx="12" cy="8" r="4" />
            <path d="M5 21c0-4 3.2-6 7-6s7 2 7 6" />
            <path d="M3 3l18 18" />
          </svg>
          <span
            style={{
              fontFamily: FONT.mono,
              fontSize: 10.5,
              letterSpacing: '0.04em',
              color: 'oklch(0.4 0.05 40)'
            }}
          >
            НОЧЬ {crime.turnNumber}
          </span>
          </>
          )}
        </div>
      )}

    </div>
  );
}
