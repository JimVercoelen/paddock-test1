const decode = (part) => {
  try {
    return decodeURIComponent(part);
  } catch {
    return null; // A broken address (like "%E0") falls back to the list instead of stopping the page.
  }
};

// Turns the part of the address after # into a screen.
export const parseHash = (hash) => {
  const path = (hash ?? '').replace(/^#/, '');

  const cost = path.match(/^\/trip\/([^/]+)\/cost\/([^/]+)\/?$/);
  if (cost) {
    const tripId = decode(cost[1]);
    const costId = decode(cost[2]);
    if (tripId !== null && costId !== null) {
      return costId === 'new' ? { view: 'cost', tripId, costId: null } : { view: 'cost', tripId, costId };
    }
  }

  const trip = path.match(/^\/trip\/([^/]+)\/?$/);
  if (trip) {
    const tripId = decode(trip[1]);
    if (tripId !== null) return { view: 'trip', tripId };
  }
  return { view: 'list' };
};

export const listHash = () => '#/';

export const tripHash = (tripId) => `#/trip/${encodeURIComponent(tripId)}`;

// costId null: the Add a cost screen.
export const costHash = (tripId, costId = null) =>
  `${tripHash(tripId)}/cost/${costId === null ? 'new' : encodeURIComponent(costId)}`;
