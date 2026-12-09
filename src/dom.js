// Builds an element: h('button', { class: 'btn', onclick }, 'Save').
export const h = (tag, props = {}, ...children) => {
  const el = document.createElement(tag);
  for (const [key, value] of Object.entries(props)) {
    if (value === undefined || value === null || value === false) continue;
    if (key.startsWith('on')) el.addEventListener(key.slice(2), value);
    else if (key === 'value') el.value = value;
    else el.setAttribute(key, value === true ? '' : value);
  }
  el.append(...children.flat(Infinity).filter((c) => c !== null && c !== undefined && c !== false));
  return el;
};

export const plural = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

export const tripSummary = (trip) =>
  `${plural(trip.people.length, 'person', 'people')} · ${trip.costs.length ? plural(trip.costs.length, 'cost') : 'no costs yet'}`;

// Marks a field wrong with its message under it, or clears it when text is empty.
export const setFieldError = (input, id, text, after = input) => {
  input.classList.toggle('field-wrong', Boolean(text));
  if (text) input.setAttribute('aria-describedby', id);
  else input.removeAttribute('aria-describedby');
  input.setAttribute('aria-invalid', text ? 'true' : 'false');
  document.getElementById(id)?.remove();
  if (text) after.after(h('p', { class: 'field-error', id }, text));
};
