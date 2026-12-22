import { useEffect, useRef, useState } from 'react';
import type { Citizen, GameView, Victim } from '@citykiller/shared';
import { DISTRICT_NAMES, KILLS_TO_WIN } from '@citykiller/shared';
import { FONT, P } from '@/design/tokens';
import { GROUP_LABELS, districtName } from '@/lib/labels';
import { play } from '@/lib/sound';
import { useStage } from '@/hooks/useStage';
import { Portrait } from './Portrait';
import { TEX } from '@/design/textures';
import { crimePhotoByIndex } from '@/design/crime';
import { PHASE_CUT_MS, phaseCutPlays } from './PhaseCut';


const NEWSPRINT = TEX.newsprint;

const AUTO_CLOSE_MS = 9000;

const KILL_ORDINAL = ['ПЕРВОЕ', 'ВТОРОЕ', 'ТРЕТЬЕ', 'ЧЕТВЁРТОЕ', 'ПЯТОЕ'];
const VICTIM_ORDINAL = ['первая', 'вторая', 'третья', 'четвёртая', 'пятая'];

function capitalize(s: string): string {
  return s ? s[0].toUpperCase() + s.slice(1) : s;
}

interface Edition {
  victim: Victim;
  citizen: Citizen;
  index: number;
}

/**
 * Утренняя газета: главный «момент» партии. Раньше убийство появлялось строкой в сводке
 * и маленькой карточкой на карте — теперь у обоих игроков на стол прилетает полоса.
 * Открывается только на новое убийство (не при входе в партию), закрывается кликом,
 * Esc/пробелом или сама через 9 секунд.
 */
export function MorningPaper({ view }: { view: GameView }) {
  const seen = useRef<{ id: string; count: number } | null>(null);
  const [edition, setEdition] = useState<Edition | null>(null);
  const [closing, setClosing] = useState(false);
  const pending = useRef<number | undefined>(undefined);

  useEffect(() => {
    const count = view.victims.length;
    const before = seen.current;
    seen.current = { id: view.id, count };
    if (!before || before.id !== view.id || count <= before.count) return;
    if (view.phase === 'finished') return;
    const victim = view.victims[count - 1];
    const citizen = view.citizens.find(c => c.id === victim.citizenId);
    if (!citizen) return;
    // убийство всегда меняет фазу (место преступления или сразу день): если на эту фазу
    // идёт перебивка, газета прилетает после неё. Таймер держим в ref, а не в cleanup
    // эффекта: view меняется часто и не должен отменять выпуск
    const wait = phaseCutPlays(view.phase) ? PHASE_CUT_MS - 150 : 0;
    window.clearTimeout(pending.current);
    pending.current = window.setTimeout(() => {
      setClosing(false);
      setEdition({ victim, citizen, index: count - 1 });
      // звонок телефона уже прозвучал — газета шлёпается на стол чуть позже
      pending.current = window.setTimeout(() => play('paper'), 500);
    }, wait);
  }, [view]);

  useEffect(() => () => window.clearTimeout(pending.current), []);

  const close = () => {
    if (!edition || closing) return;
    setClosing(true);
    play('paper');
    window.setTimeout(() => setEdition(null), 260);
  };

  useEffect(() => {
    if (!edition) return;
    const timer = window.setTimeout(close, AUTO_CLOSE_MS);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' || e.key === ' ' || e.key === 'Enter') {
        e.preventDefault();
        e.stopPropagation();
        close();
      }
    };
    window.addEventListener('keydown', onKey, { capture: true });
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('keydown', onKey, { capture: true });
    };
    // close зависит только от edition/closing
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [edition, closing]);

  const { compact, portrait, width } = useStage();
  if (!edition || view.phase === 'finished') return null;
  const narrow = compact && portrait;

  const { victim, citizen, index } = edition;
  const female = citizen.sex === 'female';
  const place = DISTRICT_NAMES[victim.districtY][victim.districtX];
  const isKiller = view.role === 'killer';
  const photo = crimePhotoByIndex(index) ?? null;
  const left = KILLS_TO_WIN - (index + 1);

  return (
    <div
      onClick={close}
      style={{
        position: 'absolute',
        inset: 0,
        zIndex: 70,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: 'oklch(0.1 0.01 55 / .62)',
        cursor: 'pointer',
        opacity: closing ? 0 : 1,
        transition: 'opacity .25s ease'
      }}
    >
      <article
        style={{
          position: 'relative',
          width: compact ? Math.min(640, width - 28) : 640,
          padding: compact ? '12px 16px 11px' : '20px 26px 18px',
          color: 'oklch(0.22 0.01 60)',
          background: NEWSPRINT
            ? `url(${NEWSPRINT}) center / 512px repeat, oklch(0.9 0.015 90)`
            : 'oklch(0.9 0.015 90)',
          borderRadius: 2,
          boxShadow: '0 2px 0 rgba(0,0,0,.28), 0 30px 60px -18px rgba(0,0,0,.9)',
          transform: 'rotate(-1.6deg)',
          animation: 'ck-news .75s cubic-bezier(.2,.9,.25,1) both'
        }}
      >
        {/* зерно газетной бумаги и пожелтевшие края */}
        <div
          aria-hidden
          style={{
            position: 'absolute',
            inset: 0,
            pointerEvents: 'none',
            background:
              'radial-gradient(oklch(0.4 0.02 70 / .08) 0.6px, transparent 0.6px) 0 0 / 3px 3px, radial-gradient(ellipse 110% 90% at 50% 50%, transparent 60%, oklch(0.7 0.05 75 / .35) 100%)'
          }}
        />

        {/* шапка */}
        <header style={{ position: 'relative', textAlign: 'center' }}>
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              fontFamily: FONT.mono,
              fontSize: 11,
              letterSpacing: '0.07em',
              color: 'oklch(0.35 0.01 60)'
            }}
          >
            <span>ВЫПУСК № {victim.turnNumber}</span>
            <span>УТРЕННЕЕ ИЗДАНИЕ</span>
            <span>ЦЕНА 5 ЦЕНТОВ</span>
          </div>
          <div
            style={{
              margin: '6px 0 4px',
              fontFamily: FONT.display,
              fontSize: narrow ? 27 : compact ? 32 : 46,
              fontWeight: 800,
              letterSpacing: '0.04em',
              lineHeight: 1,
              textTransform: 'uppercase'
            }}
          >
            Городской курьер
          </div>
          <div style={{ borderTop: '3px solid currentColor', borderBottom: '1px solid currentColor', height: 4 }} />
        </header>

        {/* заголовок */}
        <div style={{ position: 'relative', textAlign: 'center', margin: compact ? '8px 0 7px' : '12px 0 10px' }}>
          <div
            style={{
              fontFamily: FONT.mono,
              fontSize: 11,
              letterSpacing: '0.26em',
              color: P.blood
            }}
          >
            {KILL_ORDINAL[index] ?? `${index + 1}-Е`} УБИЙСТВО В ГОРОДЕ
          </div>
          <h2
            style={{
              margin: '4px 0 0',
              fontFamily: FONT.display,
              fontSize: compact ? 34 : 54,
              fontWeight: 800,
              lineHeight: 0.95,
              textTransform: 'uppercase'
            }}
          >
            {female ? 'Убита' : 'Убит'} {citizen.job.toLowerCase()}
          </h2>
          {/* убийца обводит свою работу красным карандашом */}
          {isKiller && (
            <svg
              aria-hidden
              viewBox="0 0 400 100"
              preserveAspectRatio="none"
              style={{
                position: 'absolute',
                left: '4%',
                top: '-12%',
                width: '92%',
                height: '130%',
                pointerEvents: 'none',
                overflow: 'visible'
              }}
            >
              <path
                d="M30 55C20 20 160 6 250 10s150 14 140 46-160 40-250 36S10 80 40 40"
                fill="none"
                stroke={P.blood}
                strokeWidth="3.2"
                strokeLinecap="round"
                opacity=".85"
                style={{ strokeDasharray: 1100, strokeDashoffset: 1100, animation: 'ck-pencil .9s .7s ease-out forwards' }}
              />
            </svg>
          )}
          <div style={{ marginTop: 7, fontSize: 14, fontStyle: 'italic', color: 'oklch(0.3 0.01 60)' }}>
            Тело обнаружено в районе «{place}» ({districtName(victim.districtX, victim.districtY)}).
            Полиция выехала на место.
          </div>
        </div>

        <div style={{ borderTop: '1px solid currentColor', marginBottom: 12 }} />

        {/* фото и колонки */}
        <div
          style={{
            position: 'relative',
            display: 'grid',
            gridTemplateColumns: narrow ? '1fr' : compact ? '220px 1fr' : '300px 1fr',
            gap: compact ? 12 : 18
          }}
        >
          <figure style={{ margin: 0 }}>
            <div
              style={{
                position: 'relative',
                height: compact ? 130 : 200,
                overflow: 'hidden',
                background: 'oklch(0.2 0.01 60)',
                filter: 'grayscale(1) contrast(1.15)'
              }}
            >
              {photo ? (
                <img src={photo} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
              ) : (
                <CrimeSceneSketch seed={victim.citizenId} />
              )}
              {/* растр газетной печати поверх фото */}
              <div
                aria-hidden
                style={{
                  position: 'absolute',
                  inset: 0,
                  background: 'radial-gradient(rgba(0,0,0,.35) 0.9px, transparent 1px) 0 0 / 3px 3px',
                  mixBlendMode: 'multiply',
                  opacity: 0.55
                }}
              />
              <div style={{ position: 'absolute', right: 8, bottom: 8, filter: 'grayscale(1)' }}>
                <Portrait citizen={citizen} size={64} shape="photo" ring={0} style={{ border: '3px solid oklch(0.92 0.01 90)' }} />
              </div>
            </div>
            <figcaption
              style={{
                marginTop: 5,
                fontFamily: FONT.mono,
                fontSize: 11,
                letterSpacing: 0,
                color: 'oklch(0.35 0.01 60)'
              }}
            >
              МЕСТО ПРЕСТУПЛЕНИЯ · {place.toUpperCase()}. ВРЕЗКА: {female ? 'ПОГИБШАЯ' : 'ПОГИБШИЙ'}
            </figcaption>
          </figure>

          <div
            style={{
              columnCount: compact ? 1 : 2,
              columnGap: 14,
              columnRule: '1px solid oklch(0.4 0.01 60 / .5)',
              fontFamily: "Georgia, 'Times New Roman', serif",
              fontSize: 13,
              lineHeight: 1.42,
              textAlign: 'left',
              hyphens: 'auto'
            }}
            lang="ru"
          >
            <p style={{ margin: 0 }}>
              <b>{capitalize(citizen.job)}</b>, {citizen.age} лет, из группы «{GROUP_LABELS[citizen.group]}»,{' '}
              {female ? 'найдена мёртвой' : 'найден мёртвым'} этой ночью.{' '}
              {victim.wasScared
                ? `По словам соседей, накануне ${female ? 'она была запугана' : 'он был запуган'} и ни с кем не разговаривал${female ? 'а' : ''}.`
                : `Соседи уверяют, что накануне ${female ? 'она' : 'он'} вёл${female ? 'а' : ''} себя как обычно.`}
            </p>
            <p style={{ margin: '6px 0 0' }}>
              Это уже {VICTIM_ORDINAL[index] ?? `${index + 1}-я`} жертва неизвестного.{' '}
              {left > 0
                ? `Если до пятой жертвы убийцу не найдут, дело закроют за недостатком улик.`
                : 'Комиссар требует назвать имя убийцы немедленно.'}
            </p>
            {!compact && (
              <p style={{ margin: '6px 0 0' }}>
                Полиция просит горожан не покидать свои кварталы после заката и сообщать обо всём
                подозрительном дежурному.
              </p>
            )}
          </div>
        </div>

        <div
          style={{
            position: 'relative',
            marginTop: 12,
            paddingTop: 7,
            borderTop: '1px solid currentColor',
            display: 'flex',
            justifyContent: 'space-between',
            fontFamily: FONT.mono,
            fontSize: 11,
            letterSpacing: '0.06em',
            color: 'oklch(0.38 0.01 60)'
          }}
        >
          {!narrow && (
            <span>{isKiller ? 'ВАША РАБОТА НА ПЕРВОЙ ПОЛОСЕ' : 'ДЕЛО ВЕДЁТ ДЕТЕКТИВ ГОРОДСКОЙ ПОЛИЦИИ'}</span>
          )}
          <span>{compact ? 'НАЖМИТЕ, ЧТОБЫ УБРАТЬ' : 'КЛИК ИЛИ ESC — ОТЛОЖИТЬ'}</span>
        </div>
      </article>
    </div>
  );
}

/** Пока нет фото мест преступлений: мостовая ночью, меловой контур, маркеры улик */
function CrimeSceneSketch({ seed }: { seed: number }) {
  const flip = seed % 2 === 0;
  return (
    <svg viewBox="0 0 300 200" style={{ width: '100%', height: '100%', display: 'block' }} aria-hidden>
      <defs>
        <radialGradient id="ck-flash" cx="45%" cy="40%" r="75%">
          <stop offset="0" stopColor="oklch(0.62 0.01 70)" />
          <stop offset=".6" stopColor="oklch(0.32 0.01 60)" />
          <stop offset="1" stopColor="oklch(0.12 0.01 60)" />
        </radialGradient>
        <pattern id="ck-cobble" width="22" height="14" patternUnits="userSpaceOnUse">
          <rect width="22" height="14" fill="none" />
          <path d="M0 13.5h22M11 0v7M0 7h22M5 7v7M16 7v7" stroke="oklch(0.1 0.01 60 / .5)" strokeWidth="1.2" />
        </pattern>
      </defs>
      <rect width="300" height="200" fill="url(#ck-flash)" />
      <rect width="300" height="200" fill="url(#ck-cobble)" transform="skewX(-18) translate(40 0)" />
      {/* стена и бордюр */}
      <path d="M0 0h300v34H0z" fill="oklch(0.15 0.01 60 / .8)" />
      <path d="M0 34h300" stroke="oklch(0.75 0.01 70 / .5)" strokeWidth="2" />
      {/* меловой контур */}
      <g
        transform={flip ? 'translate(300 0) scale(-1 1)' : undefined}
        fill="none"
        stroke="oklch(0.95 0.005 90)"
        strokeWidth="2.6"
        strokeLinejoin="round"
        strokeLinecap="round"
        opacity=".92"
      >
        <path d="M96 92c-9 0-15 7-14 15s9 13 17 11c7-2 11-9 9-16-2-6-6-10-12-10z" />
        <path d="M106 115c10 4 22 6 36 5l30-2c8 6 20 16 34 18l26 2M168 120c10 10 18 22 34 30l14 10M120 112c-8 12-20 22-38 26M128 118c4 14 2 28-6 40" />
      </g>
      {/* маркеры улик */}
      {[
        [212, 150, '1'],
        [70, 160, '2'],
        [236, 96, '3']
      ].map(([x, y, n]) => (
        <g key={n as string} transform={`translate(${x} ${y})`}>
          <path d="M-8 6L0-8 8 6z" fill="oklch(0.88 0.01 90)" />
          <text y="4.5" textAnchor="middle" fontSize="8" fontFamily="monospace" fontWeight="700" fill="oklch(0.15 0.01 60)">
            {n}
          </text>
        </g>
      ))}
      {/* шляпа */}
      <ellipse cx={flip ? 92 : 208} cy="70" rx="15" ry="6" fill="oklch(0.08 0.01 60)" />
      <ellipse cx={flip ? 92 : 208} cy="66" rx="9" ry="5" fill="oklch(0.08 0.01 60)" />
    </svg>
  );
}
