// Starts the app: shows the screen that matches the address.
import { replace, startRouter, tripHash } from './router.js';
import { costForm } from './screens/costForm.js';
import { newTrip } from './screens/newTrip.js';
import { settleUp } from './screens/settleUp.js';
import { tripScreen } from './screens/trip.js';
import { tripsList } from './screens/tripsList.js';
import { createStore } from './store.js';

const app = document.getElementById('app');
const store = createStore(window.localStorage);

startRouter((route) => {
  window.scrollTo(0, 0);
  if (route.screen === 'list') return tripsList(app, store);
  if (route.screen === 'new') return newTrip(app, store);
  const trip = route.tripId && store.trip(route.tripId);
  if (trip && route.screen === 'trip') return tripScreen(app, store, trip.id);
  if (trip && route.screen === 'settle') return settleUp(app, trip);
  if (trip && route.screen === 'cost') {
    if (!route.costId || trip.costs.some((c) => c.id === route.costId)) return costForm(app, store, trip.id, route.costId);
    // A cost that is gone falls back to its trip.
    return replace(tripHash(trip.id));
  }
  // An unknown address or trip falls back to the trips list.
  replace('#/');
});
