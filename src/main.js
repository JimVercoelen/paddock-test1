import { TRIP_KEY, loadTrip, saveTrip } from './store.js';
import { tripForm } from './trip-form.js';
import { tripPage, unreadablePage } from './trip-page.js';
import { buildTrip } from './trip.js';

const app = document.querySelector('#app');
let trip;
let changing = false;

const show = (title, view) => {
  const firstView = !app.hasChildNodes();
  document.title = title;
  app.replaceChildren(view);
  if (firstView) return;
  window.scrollTo(0, 0);
  // The button that opened this view is gone, so the keyboard and screen reader start at its heading.
  app.querySelector('h1').focus();
};

const save = (draft) => {
  const next = buildTrip(draft, trip);
  if (!saveTrip(next)) return false;
  trip = next;
  showTrip();
  return true;
};

const showTrip = () => {
  changing = false;
  show(trip.name, tripPage({ trip, onChange: showChange }));
};

const showChange = () => {
  changing = true;
  show('Change trip', tripForm({ trip, onSave: save, onCancel: showTrip }));
};

const showStart = () => {
  changing = false;
  show('Start a trip', tripForm({ onSave: save }));
};

const open = () => {
  const kept = loadTrip();
  trip = kept.trip;
  if (kept.status === 'kept') showTrip();
  else if (kept.status === 'none') showStart();
  else {
    changing = false;
    show("This trip can't be opened", unreadablePage({ onStart: showStart }));
  }
};

// Another tab changed the kept trip: follow it, but never throw away a form someone is filling in to change it.
window.addEventListener('storage', (event) => {
  if (event.key !== TRIP_KEY && event.key !== null) return;
  const kept = loadTrip();
  if (changing && kept.status === 'kept') trip = kept.trip;
  else open();
});

open();
