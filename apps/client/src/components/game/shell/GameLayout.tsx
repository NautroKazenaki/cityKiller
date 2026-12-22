import { useEffect, useRef, useState, type ReactNode } from 'react';
import type { Citizen, Victim } from '@citykiller/shared';
import { FONT, LAYOUT, P } from '@/design/tokens';
import { deskBackground } from '@/design/textures';
import { useStage } from '@/hooks/useStage';
import { RulesSheet } from '@/components/RulesSheet';
import { CaseTabs, type CaseTab } from './CaseTabs';
import { CrimeList } from './CrimeList';
import { LeftColumn, type LeftColumnProps } from './LeftColumn';
import { NightBlinds } from './NightBlinds';
import { TopBar, type TopBarProps } from './TopBar';

/** Вкладка телефона: участники, жертвы и телетайп — всё, что на столе стоит слева и под картой */
export const FEED_TAB = 'feed';

interface GameLayoutProps {
  bar: Omit<TopBarProps, 'onRules' | 'movesLeft' | 'abilitiesLeft'>;
  left: LeftColumnProps;
  citizens: Citizen[];
  victims: Victim[];
  /** Гасить ли лампу над картой ночью: у убийцы ночь — рабочее время */
  dimLamp?: boolean;
  map: ReactNode;
  /** Полоса над вкладками: отсчёт до обвинения */
  banner?: ReactNode;
  tabs: CaseTab[];
  tab: string;
  onTab: (id: string) => void;
  /** Содержимое открытой вкладки */
  children: ReactNode;
  /** Кнопки хода: всегда на виду, не прокручиваются */
  footer: ReactNode;
  /** Сменился — панель прокручивается к началу (выбран другой район, другая фаза) */
  scrollKey?: string;
  /** Окна поверх стола */
  overlays?: ReactNode;
}

/**
 * Стол игры, общий для обеих ролей. На большом экране — три колонки: сводка, карта,
 * папка дела. На телефоне карта сверху (или слева, если он лежит на боку), под ней
 * вкладки и кнопки хода; сводка становится отдельной вкладкой.
 */
export function GameLayout({
  bar,
  left,
  citizens,
  victims,
  dimLamp = false,
  map,
  banner,
  tabs,
  tab,
  onTab,
  children,
  footer,
  scrollKey,
  overlays
}: GameLayoutProps) {
  const { compact, portrait } = useStage();
  const [rulesOpen, setRulesOpen] = useState(false);
  const scroller = useRef<HTMLDivElement | null>(null);
  const night = bar.phase === 'night';

  // F1 — справка. Доступна всегда, даже поверх допроса и обвинения
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'F1') return;
      e.preventDefault();
      setRulesOpen(v => !v);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  useEffect(() => {
    scroller.current?.scrollTo({ top: 0 });
  }, [tab, scrollKey]);

  const topBar = (
    <TopBar
      {...bar}
      onRules={() => setRulesOpen(true)}
      movesLeft={left.movesLeft}
      abilitiesLeft={left.abilitiesLeft}
    />
  );

  const panel = (
    <div
      style={{
        flex: 1,
        minWidth: 0,
        minHeight: 0,
        display: 'flex',
        flexDirection: 'column',
        gap: compact ? 8 : 12,
        padding: compact ? '8px 10px 10px' : 0
      }}
    >
      {banner}
      <div style={{ flex: 1, minHeight: 0, display: 'flex', flexDirection: 'column' }}>
        <CaseTabs
          tabs={compact ? [...tabs, { id: FEED_TAB, label: 'СВОДКА' }] : tabs}
          active={tab}
          onSelect={onTab}
        />
        <div
          ref={scroller}
          role="tabpanel"
          style={{
            flex: 1,
            minHeight: 0,
            overflowY: 'auto',
            display: 'flex',
            flexDirection: 'column',
            gap: 12
          }}
        >
          {compact && tab === FEED_TAB ? (
            <>
              <CrimeList citizens={citizens} victims={victims} />
              <LeftColumn {...left} fluid />
            </>
          ) : (
            children
          )}
        </div>
      </div>
      <div style={{ flexShrink: 0 }}>{footer}</div>
    </div>
  );

  return (
    <div
      style={{
        position: 'relative',
        width: '100%',
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        background: deskBackground('oklch(0.2 0.012 55)', 'oklch(0.165 0.011 55)'),
        color: P.ink,
        fontFamily: FONT.sans,
        overflow: 'hidden'
      }}
    >
      {/* лампа над картой: у убийцы ночью гаснет — вместе со слоем ночи это и есть смена фазы */}
      <div
        style={{
          position: 'absolute',
          left: '50%',
          top: -160,
          width: 1100,
          height: 620,
          transform: 'translateX(-50%)',
          background:
            'radial-gradient(ellipse 50% 50% at 50% 50%, oklch(0.78 0.07 78 / .17), transparent 70%)',
          pointerEvents: 'none',
          opacity: dimLamp && night ? 0 : 1,
          transition: 'opacity .9s ease-in-out',
          animation: 'ck-lamp 6s ease-in-out infinite'
        }}
      />

      {/* ночью на стол ложится тень жалюзи */}
      <NightBlinds on={night} />

      {(!compact || portrait) && topBar}
      <RulesSheet open={rulesOpen} onClose={() => setRulesOpen(false)} />

      {compact ? (
        <div
          style={{
            flex: 1,
            minHeight: 0,
            display: 'flex',
            flexDirection: portrait ? 'column' : 'row',
            position: 'relative',
            zIndex: 10
          }}
        >
          <div style={{ flexShrink: 0, display: 'flex', justifyContent: 'center' }}>{map}</div>
          <div style={{ flex: 1, minWidth: 0, minHeight: 0, display: 'flex', flexDirection: 'column' }}>
            {!portrait && topBar}
            {panel}
          </div>
        </div>
      ) : (
        <div
          style={{
            flex: 1,
            minHeight: 0,
            display: 'flex',
            gap: LAYOUT.gap,
            padding: LAYOUT.pad,
            position: 'relative',
            zIndex: 10
          }}
        >
          <LeftColumn {...left} />
          <div style={{ flexShrink: 0, display: 'flex', alignItems: 'flex-start' }}>{map}</div>
          {panel}
        </div>
      )}

      {overlays}
    </div>
  );
}
