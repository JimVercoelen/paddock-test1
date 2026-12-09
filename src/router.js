// Turns the part of the address after # into a route.
export const parseRoute = (hash) => {
  const path = hash.replace(/^#/, '') || '/';
  if (path === '/') return { screen: 'list' };
  if (path === '/new') return { screen: 'new' };
  const trip = path.match(/^\/trip\/([^/]+)$/);
  if (trip) return { screen: 'trip', tripId: decodeURIComponent(trip[1]) };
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

// Back to where you came from inside the app, or to the trips list.
export const back = () => {
  if (steps > 0) history.back();
  else replace('#/');
};
