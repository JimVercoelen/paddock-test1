// Starts the Trips page: opens the trip saved on this device, or "Start a trip" when there is none.
import './styles.css';
import { renderAddCost } from './addCost';
import { renderBalances } from './balancesScreen';
import { putCost, removeCost } from './costs';
import { renderOverview } from './overview';
import { askToKeepData, loadTrip, saveTrip } from './storage';
import { renderTripFriends } from './tripFriends';
import type { Cost, Trip } from './trip';

const app = document.getElementById('app');

function show(screen: HTMLElement): void {
  app?.replaceChildren(screen);
  window.scrollTo(0, 0);
}

// Whether the last save worked: going back keeps the warning until a save does.
let lastSaved = true;

/** Every change is saved straight away, then the Trip overview shows it. */
function keep(trip: Trip): void {
  lastSaved = saveTrip(trip);
  showHome(trip);
}

function showTripFriends(trip: Trip | null): void {
  show(
    renderTripFriends({
      trip,
      onSave: keep,
      onBack: trip ? () => showHome(trip) : undefined,
    }),
  );
}

function showAddCost(trip: Trip, cost?: Cost): void {
  show(
    renderAddCost({
      trip,
      cost,
      onSave: (changed) => keep(putCost(trip, changed)),
      onRemove: (costId) => keep(removeCost(trip, costId)),
      onBack: () => showHome(trip),
    }),
  );
}

function showBalances(trip: Trip): void {
  show(renderBalances({ trip, onBack: () => showHome(trip) }));
}

function showHome(trip: Trip): void {
  show(
    renderOverview({
      trip,
      saved: lastSaved,
      onAddCost: () => showAddCost(trip),
      onOpenCost: (cost) => showAddCost(trip, cost),
      onFriends: () => showTripFriends(trip),
      onBalances: () => showBalances(trip),
    }),
  );
}

if (app) {
  const trip = loadTrip();
  if (trip) showHome(trip);
  else showTripFriends(null);
}

void askToKeepData();
