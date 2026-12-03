/** The page frame: teal header, the screen, and the tabs at the bottom. */
import type { ComponentChildren } from 'preact';

export type Tab = 'trip' | 'costs' | 'settle';

export const TABS: { id: Tab; label: string }[] = [
  { id: 'trip', label: 'Trip' },
  { id: 'costs', label: 'Costs' },
  { id: 'settle', label: 'Settle up' },
];

type Props = {
  smallLine: string;
  title: string;
  tab: Tab;
  onTab: (tab: Tab) => void;
  children: ComponentChildren;
};

export function Frame({ smallLine, title, tab, onTab, children }: Props) {
  return (
    <div class="frame">
      <header class="header">
        <p class="header-small">{smallLine}</p>
        <h1 class="header-title">{title}</h1>
      </header>
      <main class="screen" aria-label={TABS.find((t) => t.id === tab)?.label}>
        {children}
      </main>
      <nav class="tabs" aria-label="Screens">
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            class={`tab${t.id === tab ? ' tab-current' : ''}`}
            aria-current={t.id === tab ? 'page' : undefined}
            onClick={() => onTab(t.id)}
          >
            {t.label}
          </button>
        ))}
      </nav>
    </div>
  );
}
