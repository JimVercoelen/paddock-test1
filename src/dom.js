// Builds an element: h('button', { class: 'btn', onclick }, 'Save').
export const h = (tag, props = {}, ...children) => {
  const el = document.createElement(tag);
  for (const [key, value] of Object.entries(props)) {
    if (value === undefined || value === null || value === false) continue;
    if (key.startsWith('on')) el.addEventListener(key.slice(2), value);
    else if (key === 'value') el.value = value;
    else el.setAttribute(key, value === true ? '' : value);
  }
  el.append(...children.flat().filter((c) => c !== null && c !== undefined && c !== false));
  return el;
};

export const plural = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

export const tripSummary = (trip) =>
  `${plural(trip.people.length, 'person', 'people')} · ${trip.costs.length ? plural(trip.costs.length, 'cost') : 'no costs yet'}`;
