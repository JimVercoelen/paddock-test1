// The page's starting point: loads the shared look, reads the trip saved on this
// device, shows the right screen and asks the browser to keep the saved data.
import './styles.css';
import { renderFrame } from './frame';
import { askToKeepData, loadTrip, saveTrip } from './storage';
import { renderTripFriends } from './tripFriends';
import type { Trip } from './trip';

const app = document.getElementById('app');

function show(screen: HTMLElement): void {
  app?.replaceChildren(screen);
  window.scrollTo(0, 0);
}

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

// Stand-in home until the Trip overview arrives with TRP-6: the trip's name,
// how many friends and costs, and the way back to Trip and friends.
function showHome(trip: Trip, saved: boolean): void {
  const note = document.createElement('p');
  note.className = 'card';
  note.textContent = `${trip.friends.length} friends, ${trip.costs.length} costs saved on this device.`;
  const content: Node[] = [note];
  if (!saved) {
    const warning = document.createElement('p');
    warning.className = 'field-error';
    warning.textContent = "This browser didn't let the trip be saved on this device.";
    content.push(warning);
  }
  const friends = document.createElement('button');
  friends.type = 'button';
  friends.className = 'link-button';
  friends.textContent = 'Friends';
  friends.addEventListener('click', () => showTripFriends(trip));
  content.push(friends);
  show(renderFrame({ title: trip.name, content }));
}

if (app) {
  const trip = loadTrip();
  if (trip) showHome(trip, true);
  else showTripFriends(null);
}

void askToKeepData();
