// The page's starting point: loads the shared look, reads the trip saved on this
// device, shows it in the page frame and asks the browser to keep the saved data.
import './styles.css';
import { renderFrame } from './frame';
import { askToKeepData, loadTrip } from './storage';

// No screens yet (they come with TRP-5, TRP-6 and TRP-7): the page shows the
// frame with the saved trip's name, or a placeholder when there is none.
const app = document.getElementById('app');
if (app) {
  const trip = loadTrip();
  const note = document.createElement('p');
  note.className = 'card';
  note.textContent = trip
    ? `${trip.friends.length} friends, ${trip.costs.length} costs saved on this device.`
    : 'No trip on this device yet.';
  app.replaceChildren(renderFrame({ title: trip?.name || 'Trips', content: [note] }));
}

void askToKeepData();
