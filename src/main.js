import { replace, startRouter } from './router.js';
import { newTrip } from './screens/newTrip.js';
import { tripScreen } from './screens/trip.js';
import { tripsList } from './screens/tripsList.js';
import { createStore } from './store.js';

const app = document.getElementById('app');
const store = createStore(window.localStorage);

startRouter((route) => {
  window.scrollTo(0, 0);
  if (route.screen === 'list') return tripsList(app, store);
  if (route.screen === 'new') return newTrip(app, store);
  const trip = route.screen === 'trip' && store.trip(route.tripId);
  if (trip) return tripScreen(app, trip);
  // An unknown address or trip falls back to the trips list.
  replace('#/');
});
