import { plainEuro, showEuro } from './money.js';
import {
  addFriend, canAddCost, eraseWarning, groupHint, isFull, MAX_FRIENDS, MIN_FRIENDS, removeCost, removeFriend, renameTrip, saveCost,
  startTrip, whoWasIn,
} from './trip.js';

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
  let refusal = null; // { field, text }: `field` is the id of the field or button it is about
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
      render(`#${CSS.escape(field)}`);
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

  const openDialog = (dialog) => {
    dialog.addEventListener('close', () => dialog.remove());
    root.append(dialog);
    dialog.showModal();
  };

  const askToErase = () => {
    const dialog = el('dialog', { 'aria-labelledby': 'erase-title', 'aria-describedby': 'erase-text' },
      el('h2', { id: 'erase-title' }, 'Start a new trip?'),
      el('p', { id: 'erase-text' }, eraseWarning(trip)),
      el('div', { class: 'choices' },
        button('Keep this trip', 'plain', () => dialog.close(), { autofocus: true }),
        button('Erase and start new', 'erase', eraseTrip)));
    openDialog(dialog);
  };

  // One form for a new cost and, given a `cost`, for changing that one.
  const openCost = (cost) => {
    const input = (id, value, attributes) => {
      const node = el('input', { id, type: 'text', class: 'field', autocomplete: 'off', ...attributes });
      node.value = value;
      return node;
    };
    const what = input('cost-what', cost?.what ?? '', { placeholder: 'Such as Groceries' });
    const amount = input('cost-amount', cost ? plainEuro(cost.cents) : '', { placeholder: '0.00', inputmode: 'decimal' });

    const picks = (type, name, label, isPicked) =>
      el('div', { class: 'picks', role: type === 'radio' ? 'radiogroup' : 'group', 'aria-label': label },
        ...trip.friends.map((friend) =>
          el('label', { class: 'pick' },
            el('input', { type, name, value: friend.id, checked: isPicked(friend.id) }),
            el('span', {}, friend.name))));
    const paid = picks('radio', 'cost-paid', 'Who paid?', (id) => cost?.paidBy === id);
    const joined = picks('checkbox', 'cost-joined', 'Who joined?', (id) => cost?.joined.includes(id) ?? true);
    const picked = (group) => [...group.querySelectorAll(':checked')].map(({ value }) => value);

    // The line under a part of the form: its hint, or in its place why that part is refused.
    const part = (name, node, hint = () => '') => {
      const note = el('p', { id: `cost-${name}-note`, class: 'note' });
      node.setAttribute('aria-describedby', note.id);
      const say = (refused) => {
        note.textContent = refused ?? hint();
        note.classList.toggle('refused', Boolean(refused));
        if (refused) node.setAttribute('aria-invalid', 'true');
        else node.removeAttribute('aria-invalid');
      };
      say();
      return { note, say, focus: () => (node.matches('input') ? node : node.querySelector('input')).focus() };
    };
    const splitHint = () => (picked(joined).length ? `Split equally among ${picked(joined).length}.` : '');
    const parts = {
      what: part('what', what),
      amount: part('amount', amount, () => 'A comma or a dot both work: 12,50 or 12.50.'),
      paidBy: part('paid', paid),
      joined: part('joined', joined, splitHint),
    };
    joined.addEventListener('change', () => parts.joined.say());

    const save = () => {
      const filledIn = { id: cost?.id, what: what.value, amount: amount.value, paidBy: picked(paid)[0], joined: picked(joined) };
      const { trip: next, refusals } = saveCost(trip, filledIn);
      if (next) {
        change(null, { trip: next }, cost ? `#${CSS.escape(`cost-${cost.id}`)}` : '#add-cost');
        return;
      }
      for (const [name, { say }] of Object.entries(parts)) say(refusals[name]);
      parts[Object.keys(refusals)[0]].focus();
    };
    const remove = () => change(null, removeCost(trip, cost.id), '#costs-title');

    const dialog = el('dialog', { class: 'cost-dialog', 'aria-labelledby': 'cost-title' },
      form({}, save,
        el('h2', { id: 'cost-title' }, cost ? 'Change a cost' : 'Add a cost'),
        el('label', { for: 'cost-what' }, 'What was it?'),
        what,
        parts.what.note,
        el('label', { for: 'cost-amount' }, 'Amount'),
        el('div', { class: 'euro' }, el('span', { 'aria-hidden': 'true' }, '€'), amount),
        parts.amount.note,
        el('p', { class: 'label', 'aria-hidden': 'true' }, 'Who paid?'),
        paid,
        parts.paidBy.note,
        el('p', { class: 'label', 'aria-hidden': 'true' }, 'Who joined?'),
        joined,
        parts.joined.note,
        el('div', { class: 'choices' },
          cost ? el('button', { type: 'button', class: 'link remove', on: { click: remove } }, 'Remove this cost') : null,
          button('Cancel', 'plain', () => dialog.close()),
          button(cost ? 'Save changes' : 'Save cost', 'main'))));
    openDialog(dialog);
  };

  const costRow = (cost) =>
    el('li', {},
      el('button', { id: `cost-${cost.id}`, type: 'button', class: 'cost', on: { click: () => openCost(cost) } },
        el('span', { class: 'cost-name' }, cost.what),
        el('span', { class: 'cost-amount' }, showEuro(cost.cents)),
        el('span', { class: 'cost-who' }, whoWasIn(trip, cost))));

  const costsCard = () => {
    const open = canAddCost(trip);
    const content = trip.costs.length
      ? [el('ul', { class: 'costs' }, ...trip.costs.map(costRow)), el('p', { class: 'quiet' }, 'Pick a cost to change or remove it.')]
      : [el('div', { class: 'empty-note' },
          el('p', {}, el('strong', {}, 'No costs yet')),
          el('p', {}, open ? 'Add the first thing someone paid for.' : `Costs come once the trip has ${MIN_FRIENDS} friends.`))];
    return el('section', { class: 'card', 'aria-labelledby': 'costs-title' },
      el('div', { class: 'card-head' },
        el('h2', { id: 'costs-title', tabindex: '-1' }, 'Costs'),
        button('Add a cost', 'main', () => openCost(), { id: 'add-cost', disabled: !open })),
      ...content);
  };

  const add = () => {
    const result = addFriend(trip, drafts['friend-name'] ?? '');
    if (result.trip) delete drafts['friend-name'];
    change('friend-name', result, result.trip && isFull(result.trip) ? '#group-hint' : '#friend-name');
  };

  const chip = ({ id, name }) =>
    el('li', { class: 'chip' },
      el('span', {}, name),
      el('button', {
        id: `remove-${id}`,
        type: 'button',
        'aria-label': `Remove ${name}`,
        on: { click: () => change(`remove-${id}`, removeFriend(trip, id), '#friends-title') },
      }, '×'));

  const friendsCard = () => {
    const full = isFull(trip);
    const hint = groupHint(trip);
    const refused = ['friend-name', ...trip.friends.map(({ id }) => `remove-${id}`)].map(refusalFor).find(Boolean);
    return el('section', { class: 'card', 'aria-labelledby': 'friends-title' },
      el('div', { class: 'card-head' },
        // Takes the focus after a removal: the name field would open a phone's keyboard.
        el('h2', { id: 'friends-title', tabindex: '-1' }, 'Friends'),
        el('span', { class: 'quiet' }, `${trip.friends.length} of ${MAX_FRIENDS}`)),
      trip.friends.length ? el('ul', { class: 'chips' }, ...trip.friends.map(chip)) : null,
      form({ class: 'field-row' }, add,
        field('friend-name', { placeholder: 'Name of a friend', 'aria-label': 'Name of a friend', disabled: full }),
        button('Add', 'plain', null, { disabled: full })),
      refused ?? (hint ? message(hint, 'hint', 'group-hint') : null));
  };

  const column = (...cards) => el('div', { class: 'column' }, ...cards);

  const tripScreen = () => [
    el('header', { class: 'page-head' },
      renaming ? renameForm() : title(),
      button('Start a new trip', 'plain', askToErase)),
    ...(kept ? [] : [notKept()]),
    el('div', { class: 'columns' },
      ...(canAddCost(trip) ? [column(friendsCard(), costsCard())] : [column(friendsCard()), column(costsCard())])),
  ];

  return show;
};
