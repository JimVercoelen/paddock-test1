// Screens. All text goes in through textContent, never as HTML.
import {
  STORAGE_KEY, MAX_PEOPLE, MIN_PEOPLE, MESSAGES,
  newId, validateDraft, lockedPeople, applyDraft,
  loadTrip, saveTrip, clearTrip,
} from './trip.js';

const storage = window.localStorage;
const root = document.getElementById('app');

const ICONS = {
  back: '<path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>',
  pencil: '<path d="M4 20h4L19 9a2.8 2.8 0 0 0-4-4L4 16v4z M13.5 6.5l4 4" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>',
  close: '<path d="M6 6l12 12M18 6L6 18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
  costs: '<path d="M5 4h14v16l-2.5-1.5L14 20l-2-1.5L10 20l-2.5-1.5L5 20z M8.5 9h7M8.5 13h7" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"/>',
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
  view: null, // 'setup' | 'frame'
  tab: 'costs',
  draft: null,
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
    state.saveFailed && h('p', { class: 'message', role: 'alert' }, "This browser won't keep the trip. A private window can cause this."),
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

// ---- The sheet that asks first ----
let closeSheet = null;

function askNewTrip() {
  if (closeSheet) return; // already open (double tap)
  const previous = document.activeElement;
  const close = () => {
    closeSheet = null;
    document.removeEventListener('keydown', onKey);
    backdrop.remove();
    root.removeAttribute('aria-hidden');
    previous?.focus?.();
  };
  const onKey = (e) => { if (e.key === 'Escape') close(); };
  const go = h('button', {
    class: 'button button-danger',
    type: 'button',
    onclick: () => {
      clearTrip(storage);
      state.trip = null;
      close();
      state.tab = 'costs';
      openSetup();
    },
  }, 'Start a new trip');
  const keep = h('button', { class: 'button button-quiet', type: 'button', onclick: close }, 'Keep this trip');
  const backdrop = h('div', {
    class: 'backdrop',
    onclick: (e) => { if (e.target === backdrop) close(); },
  },
  h('div', { class: 'sheet', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'sheet-title' },
    h('div', { class: 'grabber' }),
    h('h2', { id: 'sheet-title' }, 'Start a new trip?'),
    h('p', {}, 'This trip and its costs are cleared from this phone.'),
    go,
    keep));
  closeSheet = close;
  document.addEventListener('keydown', onKey);
  root.setAttribute('aria-hidden', 'true');
  document.body.append(backdrop);
  keep.focus();
}

// ---- The frame of a saved trip ----
function renderFrame() {
  const { trip, tab } = state;
  const panel = tab === 'costs'
    ? h('section', { id: 'panel-costs', role: 'tabpanel', 'aria-labelledby': 'tab-costs' },
      h('div', { class: 'empty-panel' }, 'No costs yet'))
    : h('section', { id: 'panel-balances', role: 'tabpanel', 'aria-labelledby': 'tab-balances' });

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
  root.replaceChildren(...[].concat(state.view === 'setup' ? renderSetup() : renderFrame()));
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
  } else if (state.view === 'frame' || !hadTrip) {
    openFrame();
  }
});
