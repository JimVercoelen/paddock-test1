// The Trips page: draws the screens (trip setup, costs, the cost form, balances) and saves the trip in the browser.
// Screens. All text goes in through textContent, never as HTML.
import {
  STORAGE_KEY, MAX_PEOPLE, MIN_PEOPLE, MESSAGES,
  newId, validateDraft, lockedPeople, applyDraft,
  loadTrip, saveTrip, clearTrip,
  validateCost, addCost, updateCost, removeCost, costsNewestFirst, tripTotal,
  formatAmount, amountInput, balances, settleUp,
} from './trip.js';

const storage = window.localStorage;
const root = document.getElementById('app');

const ICONS = {
  back: '<path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>',
  pencil: '<path d="M4 20h4L19 9a2.8 2.8 0 0 0-4-4L4 16v4z M13.5 6.5l4 4" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>',
  close: '<path d="M6 6l12 12M18 6L6 18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
  costs: '<path d="M5 4h14v16l-2.5-1.5L14 20l-2-1.5L10 20l-2.5-1.5L5 20z M8.5 9h7M8.5 13h7" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"/>',
  tick: '<path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>',
  balances: '<path d="M12 4v16M5 8h14M5 8l-3 7a3 3 0 0 0 6 0zM19 8l-3 7a3 3 0 0 0 6 0zM8 20h8" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"/>',
};

function h(tag, attrs = {}, ...children) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v == null || v === false) continue;
    if (k === 'class') el.className = v;
    else if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else el.setAttribute(k, v === true ? '' : v);
  }
  for (const c of children.flat()) {
    if (c == null || c === false) continue;
    el.append(c instanceof Node ? c : document.createTextNode(String(c)));
  }
  return el;
}

function icon(name) {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('aria-hidden', 'true');
  svg.innerHTML = ICONS[name];
  return svg;
}

// ---- state ----
const state = {
  trip: loadTrip(storage),
  view: null, // 'setup' | 'frame' | 'cost'
  tab: 'costs',
  draft: null, // Trip setup's draft
  cost: null, // the cost form's draft: { id (null when new), what, amount, paidBy, joined }
  errors: {},
  saveFailed: false,
};

function blankDraft() {
  return { name: '', people: Array.from({ length: MIN_PEOPLE }, () => ({ id: newId(), name: '' })) };
}

function openSetup() {
  state.draft = state.trip
    ? { name: state.trip.name, people: state.trip.people.map((p) => ({ ...p })) }
    : blankDraft();
  state.errors = {};
  state.saveFailed = false;
  state.view = 'setup';
  render();
}

function openFrame(tab = state.tab) {
  state.view = 'frame';
  state.cost = null;
  state.tab = tab;
  render();
}

// ---- Trip setup ----
function renderSetup() {
  const editing = Boolean(state.trip);
  const { draft, errors } = state;
  const locked = lockedPeople(state.trip);
  const dup = new Set(errors.refusedIds || []);
  const filled = draft.people.filter((p) => p.name.trim()).length;

  const nameInput = h('input', {
    class: `input${errors.name ? ' refused' : ''}`,
    id: 'trip-name',
    type: 'text',
    autocomplete: 'off',
    enterkeyhint: 'next',
    maxlength: '60',
    placeholder: 'Weekend in the hills',
    'aria-invalid': errors.name ? 'true' : null,
    'aria-describedby': errors.name ? 'trip-name-msg' : null,
    value: draft.name,
    oninput: (e) => {
      draft.name = e.target.value;
      if (state.errors.name) { delete state.errors.name; e.target.classList.remove('refused'); e.target.removeAttribute('aria-invalid'); document.getElementById('trip-name-msg')?.remove(); }
    },
  });

  const rows = draft.people.map((p, i) => {
    const isLocked = locked.has(p.id);
    const input = h('input', {
      class: 'input',
      type: 'text',
      autocomplete: 'off',
      maxlength: '30',
      'aria-label': `Person ${i + 1}`,
      placeholder: `Person ${i + 1}`,
      value: p.name,
      oninput: (e) => { p.name = e.target.value; },
    });
    const remove = isLocked || draft.people.length <= 1
      ? h('span', { class: 'spacer' })
      : h('button', {
        class: 'icon-button',
        type: 'button',
        'aria-label': `Remove ${p.name.trim() || `person ${i + 1}`}`,
        onclick: () => { draft.people.splice(i, 1); clearPeopleError(); render(); },
      }, icon('close'));
    return h('div', { class: `row${dup.has(p.id) ? ' refused' : ''}`, 'data-person': p.id }, input, remove);
  });

  const canAdd = draft.people.length < MAX_PEOPLE;
  const addButton = canAdd
    ? h('button', {
      class: 'button-add',
      type: 'button',
      onclick: () => {
        const p = { id: newId(), name: '' };
        draft.people.push(p);
        render();
        root.querySelector(`[data-person="${p.id}"] input`)?.focus();
      },
    }, '+ Add a person')
    : h('p', { class: 'note' }, MESSAGES.max);

  const body = h('form', {
    class: 'screen-body',
    novalidate: true,
    onsubmit: (e) => { e.preventDefault(); submitSetup(); },
  },
  h('label', { class: 'field-label', for: 'trip-name' }, 'Trip name'),
  nameInput,
  errors.name && h('p', { class: 'message', id: 'trip-name-msg', role: 'alert' }, errors.name),
  h('div', { class: 'field-label', id: 'people-label' }, `Who's going? (${MIN_PEOPLE} to ${MAX_PEOPLE})`),
  h('div', { class: 'people', role: 'group', 'aria-labelledby': 'people-label' }, rows),
  errors.people && h('p', { class: 'message', role: 'alert' }, errors.people),
  addButton,
  locked.size > 0 && errors.people !== MESSAGES.locked && h('p', { class: 'note' }, MESSAGES.locked),
  h('button', { type: 'submit', hidden: true, tabindex: '-1' }));

  const actions = h('div', { class: 'actions' },
    state.saveFailed && h('p', { class: 'message', role: 'alert' }, SAVE_FAILED),
    h('button', { class: 'button button-main', type: 'button', onclick: submitSetup }, editing ? 'Save' : 'Start trip'),
    editing && h('button', { class: 'button-text-danger', type: 'button', onclick: askNewTrip }, 'Start a new trip'));

  return h('main', { class: 'screen', 'aria-labelledby': 'setup-title' },
    h('header', { class: 'screen-header' },
      editing && h('button', { class: 'icon-button back', type: 'button', 'aria-label': 'Back', onclick: () => openFrame() }, icon('back')),
      h('h1', { id: 'setup-title' }, editing ? 'Trip setup' : 'Start a trip')),
    body,
    actions);

  function clearPeopleError() {
    delete state.errors.people;
    delete state.errors.refusedIds;
  }
}

function submitSetup() {
  const result = validateDraft(state.draft, lockedPeople(state.trip));
  if (!result.ok) {
    state.errors = result.errors;
    render();
    const first = root.querySelector('.refused input, input.refused');
    (first || root.querySelector('.message'))?.focus?.();
    return;
  }
  let trip;
  try {
    trip = applyDraft(state.trip, result.trip);
  } catch {
    // The saved trip changed under us (another tab): start over from it.
    state.trip = loadTrip(storage);
    openSetup();
    return;
  }
  state.trip = trip;
  state.saveFailed = !saveTrip(storage, trip);
  if (state.saveFailed) { render(); return; }
  openFrame('costs');
}

const SAVE_FAILED = "This browser won't keep the trip. A private window can cause this.";

// ---- The sheet that asks first ----
let closeSheet = null;

/** Slides up from the bottom; `onGo` runs after it closes. */
function askFirst({ title, text, go: goLabel, keep: keepLabel, onGo }) {
  if (closeSheet) return; // already open (double tap)
  const previous = document.activeElement;
  const close = (refocus = true) => {
    closeSheet = null;
    document.removeEventListener('keydown', onKey);
    backdrop.remove();
    root.removeAttribute('aria-hidden');
    if (refocus) previous?.focus?.();
  };
  const onKey = (e) => { if (e.key === 'Escape') close(); };
  const go = h('button', {
    class: 'button button-danger',
    type: 'button',
    onclick: () => { close(false); onGo(); },
  }, goLabel);
  const keep = h('button', { class: 'button button-quiet', type: 'button', onclick: () => close() }, keepLabel);
  const backdrop = h('div', {
    class: 'backdrop',
    onclick: (e) => { if (e.target === backdrop) close(); },
  },
  h('div', { class: 'sheet', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'sheet-title' },
    h('div', { class: 'grabber' }),
    h('h2', { id: 'sheet-title' }, title),
    h('p', {}, text),
    go,
    keep));
  closeSheet = close;
  document.addEventListener('keydown', onKey);
  root.setAttribute('aria-hidden', 'true');
  document.body.append(backdrop);
  keep.focus();
}

function askNewTrip() {
  askFirst({
    title: 'Start a new trip?',
    text: 'This trip and its costs are cleared from this phone.',
    go: 'Start a new trip',
    keep: 'Keep this trip',
    onGo: () => {
      clearTrip(storage);
      state.trip = null;
      state.tab = 'costs';
      openSetup();
    },
  });
}

// ---- Add or change a cost ----
function openCost(id = null) {
  const c = id && state.trip.costs.find((x) => x.id === id);
  state.cost = c
    ? { id: c.id, what: c.what, amount: amountInput(c.cents), paidBy: c.paidBy, joined: [...c.joined] }
    // A new cost: nobody chosen as payer, everyone ticked as joined.
    : { id: null, what: '', amount: '', paidBy: null, joined: state.trip.people.map((p) => p.id) };
  state.errors = {};
  state.saveFailed = false;
  state.view = 'cost';
  render();
  window.scrollTo(0, 0);
}

function renderCost() {
  const { trip, cost, errors } = state;
  const editing = Boolean(cost.id);

  const message = (key) => errors[key] && h('p', { class: 'message', id: `cost-${key}-msg`, role: 'alert' }, errors[key]);
  const described = (key) => (errors[key] ? `cost-${key}-msg` : null);
  // Typing in a refused field clears its message right away.
  const settle = (key, field) => {
    if (!state.errors[key]) return;
    delete state.errors[key];
    field.classList.remove('refused');
    field.removeAttribute('aria-invalid');
    document.getElementById(`cost-${key}-msg`)?.remove();
  };

  const whatInput = h('input', {
    class: `input${errors.what ? ' refused' : ''}`,
    id: 'cost-what',
    type: 'text',
    autocomplete: 'off',
    enterkeyhint: 'next',
    maxlength: '60',
    placeholder: 'Groceries',
    'aria-invalid': errors.what ? 'true' : null,
    'aria-describedby': described('what'),
    value: cost.what,
    oninput: (e) => { cost.what = e.target.value; settle('what', e.target); },
  });

  const amountWrap = h('div', { class: `amount-field${errors.amount ? ' refused' : ''}` });
  const amountField = h('input', {
    class: 'amount',
    id: 'cost-amount',
    type: 'text',
    inputmode: 'decimal',
    autocomplete: 'off',
    enterkeyhint: 'done',
    maxlength: '12',
    placeholder: '0.00',
    'aria-invalid': errors.amount ? 'true' : null,
    'aria-describedby': described('amount'),
    value: cost.amount,
    oninput: (e) => { cost.amount = e.target.value; settle('amount', amountWrap); e.target.removeAttribute('aria-invalid'); },
  });
  amountWrap.append(h('span', { class: 'currency', 'aria-hidden': 'true' }, '€'), amountField);

  const chips = (key, multiple) => trip.people.map((p) => {
    const on = multiple ? cost.joined.includes(p.id) : cost.paidBy === p.id;
    return h('button', {
      class: `chip${multiple ? ' chip-multi' : ''}`,
      type: 'button',
      role: multiple ? 'checkbox' : 'radio',
      'aria-checked': String(on),
      onclick: () => {
        if (multiple) {
          cost.joined = on ? cost.joined.filter((id) => id !== p.id) : [...cost.joined, p.id];
        } else {
          cost.paidBy = p.id;
        }
        delete state.errors[key];
        render();
        root.querySelector(`[data-chips="${key}"] [data-id="${p.id}"]`)?.focus();
      },
      'data-id': p.id,
    }, multiple && on && icon('tick'), p.name);
  });

  const body = h('form', {
    class: 'screen-body',
    novalidate: true,
    onsubmit: (e) => { e.preventDefault(); submitCost(); },
  },
  h('label', { class: 'field-label', for: 'cost-what' }, 'What was it?'),
  whatInput,
  message('what'),
  h('label', { class: 'field-label', for: 'cost-amount' }, 'Amount'),
  amountWrap,
  message('amount'),
  h('div', { class: 'field-label', id: 'paid-label' }, 'Who paid?'),
  h('div', {
    class: `chips${errors.paidBy ? ' refused' : ''}`, role: 'radiogroup', 'aria-labelledby': 'paid-label', 'aria-describedby': described('paidBy'), 'data-chips': 'paidBy',
  }, chips('paidBy', false)),
  message('paidBy'),
  h('div', { class: 'field-label', id: 'joined-label' }, 'Who joined?'),
  h('div', {
    class: `chips${errors.joined ? ' refused' : ''}`, role: 'group', 'aria-labelledby': 'joined-label', 'aria-describedby': described('joined'), 'data-chips': 'joined',
  }, chips('joined', true)),
  message('joined'),
  h('button', { type: 'submit', hidden: true, tabindex: '-1' }));

  const actions = h('div', { class: 'actions' },
    state.saveFailed && h('p', { class: 'message', role: 'alert' }, SAVE_FAILED),
    h('button', { class: 'button button-main', type: 'button', onclick: submitCost }, editing ? 'Save' : 'Add cost'),
    editing && h('button', { class: 'button-text-danger', type: 'button', onclick: askRemoveCost }, 'Remove this cost'));

  return h('main', { class: 'screen', 'aria-labelledby': 'cost-title' },
    h('header', { class: 'screen-header' },
      h('button', { class: 'icon-button back', type: 'button', 'aria-label': 'Back', onclick: () => openFrame('costs') }, icon('back')),
      h('h1', { id: 'cost-title' }, editing ? 'Change cost' : 'Add a cost')),
    body,
    actions);
}

/** Saves the trip; on failure stays on the form with the message. */
function commit(trip) {
  if (!saveTrip(storage, trip)) {
    state.saveFailed = true;
    render();
    return false;
  }
  state.trip = trip;
  openFrame('costs');
  return true;
}

function submitCost() {
  const { cost } = state;
  const result = validateCost(cost, state.trip);
  if (!result.ok) {
    state.errors = result.errors;
    state.saveFailed = false;
    render();
    const first = root.querySelector('input.refused, .refused input, .chips.refused .chip');
    (first || root.querySelector('.message'))?.focus?.();
    return;
  }
  let trip;
  try {
    trip = cost.id ? updateCost(state.trip, cost.id, result.cost) : addCost(state.trip, result.cost);
  } catch {
    // Removed in another tab meanwhile: back to the list as it is now.
    openFrame('costs');
    return;
  }
  commit(trip);
}

function askRemoveCost() {
  const { id } = state.cost;
  const saved = state.trip.costs.find((c) => c.id === id);
  if (!saved) { openFrame('costs'); return; }
  askFirst({
    title: 'Remove this cost?',
    text: `${saved.what}, ${formatAmount(saved.cents)}, comes off the trip.`,
    go: 'Remove cost',
    keep: 'Keep it',
    onGo: () => commit(removeCost(state.trip, id)),
  });
}

// ---- Costs ----
function renderCosts() {
  const { trip } = state;
  const names = new Map(trip.people.map((p) => [p.id, p.name]));
  const costs = costsNewestFirst(trip);
  const add = h('button', { class: 'button button-main', type: 'button', onclick: () => openCost() }, 'Add a cost');

  if (!costs.length) {
    return [h('div', { class: 'empty-panel' }, 'No costs yet'), h('div', { class: 'actions' }, add)];
  }

  const joinedText = (c) => (c.joined.length === trip.people.length
    ? 'everyone'
    : c.joined.map((id) => names.get(id)).filter(Boolean).join(', '));

  const total = h('div', { class: 'green-card' },
    h('div', { class: 'label' }, 'Total spent'),
    h('div', { class: 'total amount' }, formatAmount(tripTotal(trip))),
    h('div', { class: 'label' }, costs.length === 1 ? '1 cost' : `${costs.length} costs`));

  const list = h('ul', { class: 'list-card', 'aria-label': 'Costs, newest first' }, costs.map((c) => {
    const payer = names.get(c.paidBy) || '';
    return h('li', {},
      h('button', { class: 'list-row', type: 'button', onclick: () => openCost(c.id) },
        h('span', { class: 'initial', 'aria-hidden': 'true' }, payer.slice(0, 1).toLocaleUpperCase()),
        h('span', { class: 'lines' },
          h('span', { class: 'line1' }, c.what),
          h('span', { class: 'line2' }, `${payer} paid · for ${joinedText(c)}`)),
        h('span', { class: 'amount' }, formatAmount(c.cents))));
  }));

  return [total, list, h('div', { class: 'actions' }, add)];
}

// ---- Balances and settle up ----
// Worked out from the costs each time; never stored.
function renderBalances() {
  const rows = balances(state.trip);
  const payments = settleUp(rows);
  const names = new Map(rows.map((r) => [r.id, r.name]));

  const card = payments.length
    ? h('div', { class: 'green-card' },
      h('div', { class: 'label' }, 'Settle up'),
      h('ul', { class: 'payments', 'aria-label': 'Payments that settle the trip' }, payments.map((p) => h('li', {},
        h('span', {}, `${names.get(p.from)} pays ${names.get(p.to)}`),
        h('span', { class: 'amount' }, formatAmount(p.cents))))),
      h('div', { class: 'label' }, payments.length === 1 ? '1 payment settles the trip' : `${payments.length} payments settle the trip`))
    : h('div', { class: 'green-card' },
      h('div', { class: 'total' }, 'All square'),
      h('div', { class: 'label' }, 'Nobody owes anything.'));

  const list = h('ul', { class: 'list-card', 'aria-label': 'Balance per person' }, rows.map((r) => {
    let kind = 'square';
    let text = 'square';
    if (r.balance > 0) { kind = 'gets'; text = `gets back ${formatAmount(r.balance)}`; }
    if (r.balance < 0) { kind = 'owes'; text = `owes ${formatAmount(-r.balance)}`; }
    return h('li', { class: 'list-row' },
      h('span', { class: 'initial', 'aria-hidden': 'true' }, r.name.slice(0, 1).toLocaleUpperCase()),
      h('span', { class: 'lines' },
        h('span', { class: 'line1' }, r.name),
        h('span', { class: 'line2 amount' }, `paid ${formatAmount(r.paid)} · share ${formatAmount(r.share)}`)),
      h('span', { class: `amount balance ${kind}` }, text));
  }));

  return [card, list];
}

// ---- The frame of a saved trip ----
function renderFrame() {
  const { trip, tab } = state;
  const panel = tab === 'costs'
    ? h('section', { id: 'panel-costs', class: 'panel', role: 'tabpanel', 'aria-labelledby': 'tab-costs' }, renderCosts())
    : h('section', { id: 'panel-balances', class: 'panel', role: 'tabpanel', 'aria-labelledby': 'tab-balances' }, renderBalances());

  const tabButton = (id, label) => h('button', {
    class: 'tab',
    id: `tab-${id}`,
    type: 'button',
    role: 'tab',
    'aria-selected': String(tab === id),
    'aria-controls': `panel-${id}`,
    onclick: () => openFrame(id),
  }, icon(id), label);

  return [
    h('main', { class: 'screen' },
      h('header', { class: 'trip-header' },
        h('div', { class: 'titles' },
          h('h1', {}, trip.name),
          h('div', { class: 'sub' }, trip.people.map((p) => p.name).join(', '))),
        h('button', { class: 'icon-button', type: 'button', 'aria-label': 'Change trip', onclick: openSetup }, icon('pencil'))),
      h('div', { class: 'screen-body' }, panel)),
    h('nav', { class: 'tabs', role: 'tablist', 'aria-label': 'Trip' },
      tabButton('costs', 'Costs'),
      tabButton('balances', 'Balances')),
  ];
}

function render() {
  const view = { setup: renderSetup, cost: renderCost }[state.view] || renderFrame;
  root.replaceChildren(...[].concat(view()));
}

// ---- start ----
if (state.trip) openFrame('costs');
else openSetup();

// Another tab changed or cleared the trip: follow it.
window.addEventListener('storage', (e) => {
  if (e.key !== null && e.key !== STORAGE_KEY) return;
  const hadTrip = Boolean(state.trip);
  state.trip = loadTrip(storage);
  if (closeSheet) closeSheet();
  if (!state.trip) {
    if (hadTrip || state.view !== 'setup') openSetup();
  } else if (state.view === 'cost') {
    // The cost being changed was removed elsewhere: back to the list. Otherwise keep typing.
    if (state.cost.id && !state.trip.costs.some((c) => c.id === state.cost.id)) {
      openFrame('costs');
    } else {
      // Re-render without losing the field being typed in.
      const focused = document.activeElement;
      const { id } = focused || {};
      const caret = focused?.selectionStart;
      render();
      const again = id && document.getElementById(id);
      if (again) {
        again.focus();
        if (caret != null) again.setSelectionRange?.(caret, caret);
      }
    }
  } else if (state.view === 'frame' || !hadTrip) {
    openFrame();
  }
});
