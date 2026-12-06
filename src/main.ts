// The page's starting point: loads the shared look, reads the trip saved on this
// device, shows the right screen and asks the browser to keep the saved data.
import './styles.css';
import { renderAddCost } from './addCost';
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

/** Every change is saved straight away, then the Trip overview shows it. */
function keep(trip: Trip): void {
  const saved = saveTrip(trip);
  showHome(trip, saved);
}

function showTripFriends(trip: Trip | null): void {
  show(
    renderTripFriends({
      trip,
      onSave: keep,
      onBack: trip ? () => showHome(trip, true) : undefined,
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
      onBack: () => showHome(trip, true),
    }),
  );
}

function showHome(trip: Trip, saved: boolean): void {
  show(
    renderOverview({
      trip,
      saved,
      onAddCost: () => showAddCost(trip),
      onOpenCost: (cost) => showAddCost(trip, cost),
      onFriends: () => showTripFriends(trip),
    }),
  );
}

if (app) {
  const trip = loadTrip();
  if (trip) showHome(trip, true);
  else showTripFriends(null);
}

void askToKeepData();
