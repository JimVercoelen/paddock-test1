// Turns the part of the address after # into a screen.
export const parseHash = (hash) => {
  const path = (hash ?? '').replace(/^#/, '');
  const trip = path.match(/^\/trip\/([^/]+)\/?$/);
  if (trip) {
    try {
      return { view: 'trip', tripId: decodeURIComponent(trip[1]) };
    } catch {
      // A broken address (like "%E0") falls back to the list instead of stopping the page.
    }
  }
  return { view: 'list' };
};

export const listHash = () => '#/';

export const tripHash = (tripId) => `#/trip/${encodeURIComponent(tripId)}`;
