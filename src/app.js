import { listHash, parseHash, tripHash } from './router.js';
import { loadTrips, saveTrips } from './store.js';
import {
  MAX_PEOPLE,
  MIN_PEOPLE,
  addPerson,
  checkPersonName,
  costsLabel,
  createTrip,
  peopleLabel,
  removeBlocker,
  removePerson,
  removeTrip,
  removeTripMessage,
  renamePerson,
  replaceTrip,
  validateNewTrip,
} from './trips.js';

// Builds an element. Text always goes in as text, never as HTML.
const h = (tag, attrs = {}, ...children) => {
  const el = document.createElement(tag);
  for (const [key, value] of Object.entries(attrs)) {
    if (value === null || value === undefined || value === false) continue;
    if (key.startsWith('on')) el.addEventListener(key.slice(2), value);
    else if (key === 'class') el.className = value;
    else if (key === 'value') el.value = value;
    else el.setAttribute(key, value === true ? '' : value);
  }
  for (const child of children.flat()) {
    if (child === null || child === undefined || child === false) continue;
    el.append(typeof child === 'string' ? document.createTextNode(child) : child);
  }
  return el;
};

export const startApp = ({ root, storage = window.localStorage, location = window.location } = {}) => {
  const state = { loaded: loadTrips(storage), route: parseHash(location.hash), panel: null, focus: null };

  const trips = () => (state.loaded.ok ? state.loaded.trips : []);
  const findTrip = (id) => trips().find((t) => t.id === id);

  const commit = (nextTrips) => {
    if (!state.loaded.ok) return; // unreadable saved trips are never overwritten
    state.loaded = { ok: true, trips: nextTrips };
    saveTrips(storage, nextTrips);
  };

  const go = (hash) => {
    if (location.hash === hash) onRoute();
    else location.hash = hash;
  };

  const openPanel = (panel, focus) => {
    state.panel = panel;
    state.focus = focus;
    render();
  };

  const closePanel = () => {
    state.panel = null;
    render();
  };

  // ----- Panels -----

  // A message goes away as soon as its field is typed in. No redraw, so the cursor stays put.
  const field = ({ id, label, hint, value, placeholder, error, oninput, clearError }) => {
    const message = error ? h('p', { class: 'error', id: `${id}-error` }, error) : null;
    const input = h('input', {
      id,
      type: 'text',
      class: error ? 'input invalid' : 'input',
      value,
      placeholder,
      autocomplete: 'off',
      'aria-invalid': error ? 'true' : null,
      'aria-describedby': error ? `${id}-error` : null,
      oninput: (e) => {
        oninput(e);
        if (!message) return;
        clearError();
        message.remove();
        input.classList.remove('invalid');
        input.removeAttribute('aria-invalid');
        input.removeAttribute('aria-describedby');
      },
    });
    return h(
      'div',
      { class: 'field' },
      label && h('label', { for: id }, label, hint && h('span', { class: 'hint' }, ` ${hint}`)),
      input,
      message,
    );
  };

  const panelShell = (title, body, onsubmit) =>
    h(
      'div',
      {
        class: 'backdrop',
        onclick: (e) => {
          if (e.target === e.currentTarget) closePanel();
        },
      },
      h(
        'form',
        { class: 'panel', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'panel-title', novalidate: true, onsubmit },
        h('h2', { id: 'panel-title' }, title),
        body,
      ),
    );

  const actions = (...buttons) => h('div', { class: 'actions' }, ...buttons);

  const cancelButton = (label = 'Cancel') =>
    h('button', { type: 'button', class: 'button outline', onclick: closePanel }, label);

  const startPanel = (panel) => {
    const { errors } = panel;
    const submit = (e) => {
      e.preventDefault();
      const result = validateNewTrip(panel);
      if (!result.ok) {
        panel.errors = result.errors;
        state.focus = result.errors.name ? '#trip-name' : `#person-${result.errors.people.findIndex(Boolean)}`;
        render();
        return;
      }
      const trip = createTrip(panel);
      commit([...trips(), trip]);
      state.panel = null;
      go(tripHash(trip.id));
    };
    return panelShell(
      'Start a trip',
      [
        field({
          id: 'trip-name',
          label: 'Trip name',
          value: panel.name,
          placeholder: 'Like "Ardennes weekend"',
          error: errors?.name,
          oninput: (e) => (panel.name = e.target.value),
          clearError: () => (panel.errors.name = null),
        }),
        h(
          'fieldset',
          { class: 'field' },
          h('legend', {}, "Who's going?", h('span', { class: 'hint' }, ` ${MIN_PEOPLE} to ${MAX_PEOPLE} people`)),
          panel.names.map((value, i) =>
            field({
              id: `person-${i}`,
              value,
              placeholder: 'Name',
              error: errors?.people[i],
              oninput: (e) => (panel.names[i] = e.target.value),
              clearError: () => (panel.errors.people[i] = null),
            }),
          ),
          errors?.group && h('p', { class: 'error' }, errors.group),
        ),
        panel.names.length < MAX_PEOPLE &&
          h(
            'button',
            {
              type: 'button',
              class: 'link',
              onclick: () => {
                panel.names.push('');
                if (panel.errors) panel.errors.people.push(null);
                state.focus = `#person-${panel.names.length - 1}`;
                render();
              },
            },
            '+ Add someone',
          ),
        actions(h('button', { type: 'submit', class: 'button primary' }, 'Start trip'), cancelButton()),
      ],
      submit,
    );
  };

  const removeTripPanel = (panel) => {
    const trip = findTrip(panel.tripId);
    if (!trip) return null;
    return panelShell(
      `Remove ${trip.name}?`,
      [
        h('p', { class: 'muted' }, removeTripMessage(trip)),
        actions(h('button', { type: 'submit', class: 'button danger' }, 'Remove trip'), cancelButton('Keep it')),
      ],
      (e) => {
        e.preventDefault();
        commit(removeTrip(trips(), trip.id));
        closePanel();
      },
    );
  };

  const personPanel = (panel) => {
    const trip = findTrip(panel.tripId);
    if (!trip) return null;
    const adding = panel.personId === null;
    const blocker = adding ? null : removeBlocker(trip, panel.personId);
    const submit = (e) => {
      e.preventDefault();
      const error = checkPersonName(trip, panel.name, panel.personId);
      if (error) {
        panel.error = error;
        state.focus = '#person-name';
        render();
        return;
      }
      const next = adding ? addPerson(trip, panel.name) : renamePerson(trip, panel.personId, panel.name);
      commit(replaceTrip(trips(), next));
      closePanel();
    };
    return panelShell(
      adding ? 'Add someone' : 'Change name',
      [
        field({
          id: 'person-name',
          label: 'Name',
          value: panel.name,
          placeholder: 'Name',
          error: panel.error,
          oninput: (e) => (panel.name = e.target.value),
          clearError: () => (panel.error = null),
        }),
        actions(
          h('button', { type: 'submit', class: 'button primary' }, adding ? 'Add' : 'Save name'),
          cancelButton(),
        ),
        !adding &&
          h(
            'div',
            { class: 'remove-person' },
            h(
              'button',
              {
                type: 'button',
                class: 'button danger-outline',
                disabled: blocker !== null,
                'aria-describedby': blocker ? 'remove-blocker' : null,
                onclick: () => {
                  commit(replaceTrip(trips(), removePerson(trip, panel.personId)));
                  closePanel();
                },
              },
              `Remove ${trip.people.find((p) => p.id === panel.personId)?.name ?? ''}`,
            ),
            blocker && h('p', { class: 'muted small', id: 'remove-blocker' }, blocker),
          ),
      ],
      submit,
    );
  };

  const drawPanel = () => {
    const panel = state.panel;
    if (!panel) return null;
    if (panel.type === 'start') return startPanel(panel);
    if (panel.type === 'remove') return removeTripPanel(panel);
    if (panel.type === 'person') return personPanel(panel);
    return null;
  };

  // ----- Screens -----

  const openStart = () =>
    openPanel({ type: 'start', name: '', names: Array(MIN_PEOPLE).fill(''), errors: null }, '#trip-name');

  const listScreen = () => {
    if (!state.loaded.ok) {
      return h(
        'div',
        { class: 'page narrow' },
        h('header', { class: 'page-head' }, h('div', {}, h('h1', {}, 'Trips'))),
        h(
          'section',
          { class: 'notice bad', role: 'alert' },
          h('h2', {}, "We can't read your saved trips"),
          h(
            'p',
            {},
            "They are still on this device and nothing was changed. You can't start a new trip for now, so they don't get overwritten.",
          ),
          h(
            'button',
            {
              type: 'button',
              class: 'button outline',
              onclick: () => {
                state.loaded = loadTrips(storage);
                render();
              },
            },
            'Try again',
          ),
        ),
      );
    }

    const all = trips();
    if (all.length === 0) {
      return h(
        'div',
        { class: 'page narrow' },
        h('header', { class: 'page-head' }, h('div', {}, h('h1', {}, 'Trips'))),
        h(
          'section',
          { class: 'card empty' },
          h('h2', {}, 'No trips yet'),
          h('p', { class: 'muted' }, "Start one for your next weekend away: add who's going, note each cost, and see who owes whom."),
          h('button', { type: 'button', class: 'button primary wide', onclick: openStart }, 'Start a trip'),
        ),
      );
    }

    return h(
      'div',
      { class: 'page narrow' },
      h(
        'header',
        { class: 'page-head' },
        h(
          'div',
          {},
          h('h1', {}, 'Trips'),
          h('p', { class: 'muted' }, `${all.length} ${all.length === 1 ? 'trip' : 'trips'} on this device`),
        ),
        h('button', { type: 'button', class: 'button primary head-action', onclick: openStart }, 'Start a trip'),
      ),
      h(
        'ul',
        { class: 'trip-list' },
        [...all].reverse().map((trip) =>
          h(
            'li',
            { class: 'card trip-row' },
            h(
              'a',
              { class: 'trip-link', href: tripHash(trip.id) },
              h('span', { class: 'row-title' }, trip.name),
              h('span', { class: 'row-sub' }, `${peopleLabel(trip)} · ${costsLabel(trip)}`),
            ),
            h(
              'button',
              {
                type: 'button',
                class: 'text-danger',
                'aria-label': `Remove ${trip.name}`,
                onclick: () => openPanel({ type: 'remove', tripId: trip.id }, '.panel .button.outline'),
              },
              'Remove',
            ),
            h('a', { class: 'chevron', href: tripHash(trip.id), 'aria-hidden': 'true', tabindex: '-1' }, '›'),
          ),
        ),
      ),
    );
  };

  const tripScreen = (trip) =>
    h(
      'div',
      { class: 'page wide' },
      h('a', { class: 'back', href: listHash() }, '‹ Trips'),
      h('header', { class: 'trip-head' }, h('h1', {}, trip.name), h('p', { class: 'muted' }, `${peopleLabel(trip)} · ${costsLabel(trip)}`)),
      h(
        'div',
        { class: 'trip-grid' },
        h(
          'section',
          { class: 'card people', 'aria-labelledby': 'people-title' },
          h('h2', { class: 'card-title', id: 'people-title' }, 'People'),
          h(
            'div',
            { class: 'chips' },
            trip.people.map((p) =>
              h(
                'button',
                {
                  type: 'button',
                  class: 'chip',
                  onclick: () =>
                    openPanel({ type: 'person', tripId: trip.id, personId: p.id, name: p.name, error: null }, '#person-name'),
                },
                p.name,
              ),
            ),
            trip.people.length < MAX_PEOPLE &&
              h(
                'button',
                {
                  type: 'button',
                  class: 'chip add',
                  onclick: () =>
                    openPanel({ type: 'person', tripId: trip.id, personId: null, name: '', error: null }, '#person-name'),
                },
                '+ Add someone',
              ),
          ),
          h('p', { class: 'muted small' }, 'Tap a name to change it.'),
        ),
      ),
    );

  // ----- Drawing and moving between screens -----

  function render() {
    const route = state.route;
    let screen;
    if (route.view === 'trip') {
      const trip = findTrip(route.tripId);
      if (!trip) {
        location.replace(listHash());
        return;
      }
      screen = tripScreen(trip);
    } else {
      screen = listScreen();
    }
    root.replaceChildren(screen, drawPanel() ?? '');
    document.body.classList.toggle('panel-open', Boolean(state.panel));

    if (state.focus) {
      root.querySelector(state.focus)?.focus();
      state.focus = null;
    }
  }

  function onRoute() {
    state.route = parseHash(location.hash);
    state.panel = null;
    render();
    window.scrollTo(0, 0);
  }

  window.addEventListener('hashchange', onRoute);
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && state.panel) closePanel();
  });

  render();
};
