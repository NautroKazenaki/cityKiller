import type { KeyboardEvent } from 'react';
import { FONT, P } from '@/design/tokens';

export interface CaseTab {
  id: string;
  label: string;
}

interface CaseTabsProps {
  tabs: CaseTab[];
  active: string;
  onSelect: (id: string) => void;
}

/** Табы папки дела. Активный сливается с панелью под ним. Стрелки листают вкладки. */
export function CaseTabs({ tabs, active, onSelect }: CaseTabsProps) {
  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const step = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
    if (!step) return;
    e.preventDefault();
    const next = (tabs.findIndex(t => t.id === active) + step + tabs.length) % tabs.length;
    onSelect(tabs[next].id);
    (e.currentTarget.children[next] as HTMLElement).focus();
  };

  return (
    <div role="tablist" onKeyDown={onKeyDown} style={{ display: 'flex', gap: 3, flexShrink: 0 }}>
      {tabs.map(t => {
        const on = t.id === active;
        return (
          <button
            key={t.id}
            role="tab"
            aria-selected={on}
            tabIndex={on ? 0 : -1}
            onClick={() => onSelect(t.id)}
            style={{
              flex: '1 1 auto',
              minWidth: 0,
              height: 36,
              padding: '0 6px',
              whiteSpace: 'nowrap',
              borderRadius: '4px 4px 0 0',
              borderTop: `1px solid ${on ? 'oklch(0.3 0.015 55)' : 'oklch(0.27 0.014 55)'}`,
              borderLeft: `1px solid ${on ? 'oklch(0.3 0.015 55)' : 'oklch(0.27 0.014 55)'}`,
              borderRight: `1px solid ${on ? 'oklch(0.3 0.015 55)' : 'oklch(0.27 0.014 55)'}`,
              borderBottom: 'none',
              background: on ? 'oklch(0.225 0.013 55)' : 'oklch(0.185 0.011 55)',
              color: on ? P.gold : 'oklch(0.58 0.014 80)',
              fontFamily: FONT.mono,
              fontSize: 12,
              letterSpacing: '0.04em',
              cursor: 'pointer'
            }}
          >
            {t.label}
          </button>
        );
      })}
    </div>
  );
}
