import { greeting } from './greeting.js';
import { loadTrip, saveTrip, TRIP_KEY } from './store.js';
import { tripPage } from './trip-page.js';

document.title = greeting('Starter');

const show = tripPage(document.querySelector('#app'), (trip) => saveTrip(trip));
show(loadTrip());

// Another tab changed the trip: follow it, so this tab never saves an older one over it.
window.addEventListener('storage', ({ key }) => {
  if (key === TRIP_KEY || key === null) show(loadTrip());
});
