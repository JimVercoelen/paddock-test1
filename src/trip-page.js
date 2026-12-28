import { addFriend, eraseWarning, groupHint, isFull, MAX_FRIENDS, removeFriend, renameTrip, startTrip } from './trip.js';

const NOT_KEPT = "This browser can't keep your trip. It will be gone once you close this page.";

// Text only ever goes in as text nodes and attributes, so a typed name can't run as code.
const el = (tag, { on = {}, ...attributes } = {}, ...children) => {
  const node = document.createElement(tag);
  for (const [name, value] of Object.entries(attributes)) {
    if (value === true) node.setAttribute(name, '');
    else if (value !== false && value != null) node.setAttribute(name, value);
  }
  for (const [event, handler] of Object.entries(on)) node.addEventListener(event, handler);
  node.append(...children.filter((child) => child != null));
  return node;
};

const button = (text, kind, onClick, attributes = {}) =>
  el('button', { type: onClick ? 'button' : 'submit', class: `button ${kind}`, on: onClick ? { click: onClick } : {}, ...attributes }, text);

const message = (text, kind, id) =>
  el('p', { id, class: `message ${kind}`, role: kind === 'refusal' ? 'alert' : 'status', tabindex: '-1' }, text);

const form = (attributes, onSubmit, ...children) =>
  el('form', { novalidate: true, ...attributes, on: { submit: (event) => { event.preventDefault(); onSubmit(); } } }, ...children);

// `keep(trip)` stores the trip (null erases it) and says whether that worked.
export const tripPage = (root, keep) => {
  let trip = null;
  let kept = true;
  let renaming = false;
  let refusal = null; // { field, text }: shown under the field it is about
  let drafts = {}; // what is typed but not saved yet, per field

  const render = (focus) => {
    root.replaceChildren(...(trip ? tripScreen() : [emptyScreen()]));
    if (focus) root.querySelector(focus)?.focus();
  };

  const show = (next) => {
    trip = next;
    kept = true;
    renaming = false;
    refusal = null;
    drafts = {};
    render();
  };

  const change = (field, result, focus) => {
    if (result.refusal) {
      refusal = { field, text: result.refusal };
      render(`#${field}`);
      return;
    }
    trip = result.trip;
    kept = keep(trip);
    refusal = null;
    render(focus);
  };

  const field = (id, attributes) => {
    const refused = refusal?.field === id;
    const input = el('input', {
      id,
      type: 'text',
      class: 'field',
      autocomplete: 'off',
      'aria-invalid': refused && 'true',
      'aria-describedby': refused && `${id}-refusal`,
      on: { input: () => { drafts[id] = input.value; } },
      ...attributes,
    });
    input.value = drafts[id] ?? '';
    return input;
  };

  const refusalFor = (id) => (refusal?.field === id ? message(refusal.text, 'refusal', `${id}-refusal`) : null);

  const notKept = () => (kept ? null : message(NOT_KEPT, 'refusal'));

  const start = () => {
    const result = startTrip(drafts['trip-name'] ?? '');
    if (result.trip) drafts = {};
    change('trip-name', result, '#friend-name');
  };

  const emptyScreen = () =>
    el('div', { class: 'empty-trip' },
      el('h1', {}, 'Who owes whom?'),
      el('p', { class: 'intro' }, "Keep a trip's costs together and see who pays whom back."),
      form({ class: 'card' }, start,
        el('label', { for: 'trip-name' }, 'Name your trip'),
        field('trip-name', { placeholder: 'Such as Ardennes weekend' }),
        refusalFor('trip-name'),
        button('Start the trip', 'main')),
      notKept() ?? el('p', { class: 'quiet' }, 'Your trip stays in this browser.'));

  const openRename = () => {
    renaming = true;
    refusal = null;
    drafts['new-name'] = trip.name;
    render('#new-name');
    root.querySelector('#new-name').select();
  };

  const closeRename = () => {
    renaming = false;
    refusal = null;
    render('#rename');
  };

  const saveName = () => {
    const result = renameTrip(trip, drafts['new-name']);
    if (result.trip) renaming = false;
    change('new-name', result, '#rename');
  };

  const renameForm = () => {
    const node = form({ class: 'rename' }, saveName,
      el('label', { for: 'new-name' }, 'Name of the trip'),
      el('div', { class: 'field-row' },
        field('new-name'),
        button('Save', 'main'),
        button('Cancel', 'plain', closeRename)),
      refusalFor('new-name'));
    node.addEventListener('keydown', (event) => { if (event.key === 'Escape') closeRename(); });
    return node;
  };

  const title = () =>
    el('div', { class: 'title' },
      el('p', { class: 'quiet' }, 'Trip'),
      el('h1', {}, trip.name),
      ' ',
      el('button', { id: 'rename', type: 'button', class: 'link', on: { click: openRename } }, 'Rename'));

  const eraseTrip = () => {
    renaming = false;
    drafts = {};
    change('trip-name', { trip: null }, '#trip-name');
  };

  const askToErase = () => {
    const dialog = el('dialog', { 'aria-labelledby': 'erase-title', 'aria-describedby': 'erase-text', on: { close: () => dialog.remove() } },
      el('h2', { id: 'erase-title' }, 'Start a new trip?'),
      el('p', { id: 'erase-text' }, eraseWarning(trip)),
      el('div', { class: 'choices' },
        button('Keep this trip', 'plain', () => dialog.close(), { autofocus: true }),
        button('Erase and start new', 'erase', eraseTrip)));
    root.append(dialog);
    dialog.showModal();
  };

  const add = () => {
    const result = addFriend(trip, drafts['friend-name'] ?? '');
    if (result.trip) delete drafts['friend-name'];
    change('friend-name', result, result.trip && isFull(result.trip) ? '#group-hint' : '#friend-name');
  };

  const chip = ({ id, name }) =>
    el('li', { class: 'chip' },
      el('span', {}, name),
      el('button', { type: 'button', 'aria-label': `Remove ${name}`, on: { click: () => change('friend-name', removeFriend(trip, id), '#friends-title') } }, '×'));

  const friendsCard = () => {
    const full = isFull(trip);
    const hint = groupHint(trip);
    return el('section', { class: 'card', 'aria-labelledby': 'friends-title' },
      el('div', { class: 'card-head' },
        // Takes the focus after a removal: the name field would open a phone's keyboard.
        el('h2', { id: 'friends-title', tabindex: '-1' }, 'Friends'),
        el('span', { class: 'quiet' }, `${trip.friends.length} of ${MAX_FRIENDS}`)),
      trip.friends.length ? el('ul', { class: 'chips' }, ...trip.friends.map(chip)) : null,
      form({ class: 'field-row' }, add,
        field('friend-name', { placeholder: 'Name of a friend', 'aria-label': 'Name of a friend', disabled: full }),
        button('Add', 'plain', null, { disabled: full })),
      refusalFor('friend-name') ?? (hint ? message(hint, 'hint', 'group-hint') : null));
  };

  const tripScreen = () => [
    el('header', { class: 'page-head' },
      renaming ? renameForm() : title(),
      button('Start a new trip', 'plain', askToErase)),
    ...(kept ? [] : [notKept()]),
    el('div', { class: 'columns' }, el('div', { class: 'column' }, friendsCard())),
  ];

  return show;
};
