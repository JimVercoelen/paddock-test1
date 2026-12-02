import { formatTripDates } from '../trips/trips';
import type { Trip } from '../trips/types';
import { PeopleScreen } from './PeopleScreen';
import { PlanScreen } from './PlanScreen';

const TABS = ['Plan', 'Costs', 'Balances', 'People'] as const;
export type Tab = (typeof TABS)[number];

type Props = {
  trip: Trip;
  tab: Tab;
  onTab: (tab: Tab) => void;
  onBack: () => void;
  onChange: (trip: Trip) => void;
};

/** Inside a trip: a back link, the section's title and the tab bar at the bottom. */
export function TripScreen({ trip, tab, onTab, onBack, onChange }: Props) {
  const panelId = `panel-${tab.toLowerCase()}`;
  return (
    <div className="trip-screen">
      <main
        className="page"
        id={panelId}
        role="tabpanel"
        aria-labelledby={`tab-${tab.toLowerCase()}`}
      >
        <header className="page-header">
          <button type="button" className="back" onClick={onBack}>
            ‹ All trips
          </button>
          <h1>{tab}</h1>
          <p className="muted sub">
            {trip.name} · {formatTripDates(trip)}
          </p>
        </header>

        {tab === 'People' ? (
          <PeopleScreen trip={trip} onChange={onChange} />
        ) : tab === 'Plan' ? (
          <PlanScreen trip={trip} onChange={onChange} />
        ) : (
          <ComingSoon tab={tab} />
        )}
      </main>

      <nav className="tab-bar" aria-label="Trip sections">
        <div role="tablist" className="tab-list">
          {TABS.map((t) => (
            <button
              key={t}
              id={`tab-${t.toLowerCase()}`}
              type="button"
              role="tab"
              aria-selected={t === tab}
              aria-controls={t === tab ? panelId : undefined}
              className={`tab${t === tab ? ' tab-active' : ''}`}
              onClick={() => onTab(t)}
            >
              <span className="tab-marker" aria-hidden="true" />
              {t}
            </button>
          ))}
        </div>
      </nav>
    </div>
  );
}

type SoonTab = Exclude<Tab, 'People' | 'Plan'>;

const SOON: Record<SoonTab, string> = {
  Costs: 'Shared costs will show up here.',
  Balances: 'Who owes whom will show up here.',
};

/** Costs and Balances come with their own tickets; until then each tab says what it will hold. */
function ComingSoon({ tab }: { tab: SoonTab }) {
  return (
    <section className="empty-state" aria-label={tab}>
      <p className="muted">{SOON[tab]}</p>
    </section>
  );
}
