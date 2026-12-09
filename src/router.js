// Turns the part of the address after # into a route.
export const parseRoute = (hash) => {
  const path = hash.replace(/^#/, '') || '/';
  if (path === '/') return { screen: 'list' };
  if (path === '/new') return { screen: 'new' };
  const trip = path.match(/^\/trip\/([^/]+)$/);
  if (trip) return { screen: 'trip', tripId: decodeURIComponent(trip[1]) };
  const settle = path.match(/^\/trip\/([^/]+)\/settle$/);
  if (settle) return { screen: 'settle', tripId: decodeURIComponent(settle[1]) };
  const cost = path.match(/^\/trip\/([^/]+)\/cost\/([^/]+)$/);
  if (cost) {
    const costId = decodeURIComponent(cost[2]);
    return { screen: 'cost', tripId: decodeURIComponent(cost[1]), costId: costId === 'new' ? null : costId };
  }
  return { screen: 'unknown' };
};

let steps = 0;

// Renders the current route now and on every change of the address.
export const startRouter = (render) => {
  window.addEventListener('hashchange', () => {
    steps += 1;
    render(parseRoute(location.hash));
  });
  render(parseRoute(location.hash));
};

export const go = (hash) => { location.hash = hash; };
export const replace = (hash) => { location.replace(hash); };

// Back to where you came from inside the app, or to the given screen.
export const back = (fallback = '#/') => {
  if (steps > 0) history.back();
  else replace(fallback);
};

export const tripHash = (tripId) => `#/trip/${encodeURIComponent(tripId)}`;
export const settleHash = (tripId) => `${tripHash(tripId)}/settle`;
export const costHash = (tripId, costId) => `${tripHash(tripId)}/cost/${costId ? encodeURIComponent(costId) : 'new'}`;
