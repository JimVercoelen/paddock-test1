// Starts the page: opens the kept trip, switches between the trip page and its forms, and saves every change.
import { costForm } from './cost-form.js';
import { costConflict, peopleConflict, putCost, removeCost } from './cost.js';
import { TRIP_KEY, loadTrip, saveTrip } from './store.js';
import { tripForm } from './trip-form.js';
import { tripPage, unreadablePage } from './trip-page.js';
import { buildTrip } from './trip.js';

const app = document.querySelector('#app');
let trip;
let formOpen = false;

const show = (title, view) => {
  const firstView = !app.hasChildNodes();
  document.title = title;
  app.replaceChildren(view);
  if (firstView) return;
  window.scrollTo(0, 0);
  // The button that opened this view is gone, so the keyboard and screen reader start at its heading.
  app.querySelector('h1').focus();
};

// Keeps the trip and shows it, or returns a message when the browser refuses.
const keep = (next) => {
  if (!saveTrip(next)) {
    return "This browser couldn't keep the trip. Allow it to store data for this page, then try again.";
  }
  trip = next;
  showTrip();
  return undefined;
};

const save = (draft) => (trip && peopleConflict(trip, draft.people)) || keep(buildTrip(draft, trip));

const saveCost = (draft) => costConflict(trip, draft) || keep(putCost(trip, draft));

const showTrip = () => {
  formOpen = false;
  show(trip.name, tripPage({ trip, onChange: showChange, onAddCost: () => showCost(), onOpenCost: showCost }));
};

const showChange = () => {
  formOpen = true;
  show('Change trip', tripForm({ trip, onSave: save, onCancel: showTrip }));
};

const showCost = (cost) => {
  formOpen = true;
  show(
    cost ? 'Change cost' : 'Add a cost',
    costForm({ trip, cost, onSave: saveCost, onRemove: (id) => keep(removeCost(trip, id)), onCancel: showTrip }),
  );
};

const showStart = () => {
  formOpen = false;
  show('Start a trip', tripForm({ onSave: save }));
};

const open = () => {
  const kept = loadTrip();
  trip = kept.trip;
  if (kept.status === 'kept') showTrip();
  else if (kept.status === 'none') showStart();
  else {
    formOpen = false;
    show("This trip can't be opened", unreadablePage({ onStart: showStart }));
  }
};

// Another tab changed the kept trip: follow it, but never throw away a form someone is filling in.
window.addEventListener('storage', (event) => {
  if (event.key !== TRIP_KEY && event.key !== null) return;
  const kept = loadTrip();
  if (formOpen && kept.status === 'kept') trip = kept.trip;
  else open();
});

open();
