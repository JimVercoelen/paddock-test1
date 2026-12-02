import { useState } from 'react';
import { formatTripDates } from '../trips/trips';
import type { Trip } from '../trips/types';
import { CostFormScreen } from './CostFormScreen';
import { CostsScreen } from './CostsScreen';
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

/** The Cost form, open over the trip's tabs: a new cost, or the id of the one being edited. */
type CostForm = { costId: string | null };

/**
 * Inside a trip: a back link, the section's title and the tab bar at the bottom.
 * The Cost form is a page of its own, shown instead of the tabs while it is open.
 */
export function TripScreen({ trip, tab, onTab, onBack, onChange }: Props) {
  const [costForm, setCostForm] = useState<CostForm | null>(null);
  const panelId = `panel-${tab.toLowerCase()}`;

  // A cost that is gone (deleted) never reopens as a blank new one: the tabs show instead.
  const editing = costForm?.costId ? trip.costs.find((c) => c.id === costForm.costId) : null;
  if (costForm && (costForm.costId === null || editing)) {
    return (
      <CostFormScreen
        key={costForm.costId ?? 'new'}
        trip={trip}
        cost={editing ?? null}
        onChange={onChange}
        onDone={() => setCostForm(null)}
      />
    );
  }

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
        ) : tab === 'Costs' ? (
          <CostsScreen
            trip={trip}
            onAdd={() => setCostForm({ costId: null })}
            onOpen={(cost) => setCostForm({ costId: cost.id })}
          />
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

type SoonTab = Exclude<Tab, 'People' | 'Plan' | 'Costs'>;

const SOON: Record<SoonTab, string> = {
  Balances: 'Who owes whom will show up here.',
};

/** Balances comes with its own ticket; until then the tab says what it will hold. */
function ComingSoon({ tab }: { tab: SoonTab }) {
  return (
    <section className="empty-state" aria-label={tab}>
      <p className="muted">{SOON[tab]}</p>
    </section>
  );
}
