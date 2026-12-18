import {
  addItem, changeItem, checkTrip, countDays, daysOf, formatDay, formatDayWithYear, formatRange,
  itemsOn, keepChange, maxPeople, minPeople, newId, openTrip, removeItem, tooManyPeople, withDetails,
} from './trip.js';

const daysPerStep = 60;
const tabs = { plan: 'Plan', costs: 'Costs', settle: 'Settle up' };
const notKept = 'This browser refused to keep the trip. Allow it to store data for this page, then try again.';

// Text always goes in as text, never as HTML.
const h = (tag, props = {}, ...children) => {
  const node = document.createElement(tag);
  for (const [name, value] of Object.entries(props)) {
    if (name.startsWith('on')) node.addEventListener(name.slice(2), value);
    else if (value === true) node.setAttribute(name, '');
    else if (value !== false && value != null) node.setAttribute(name, value);
  }
  node.append(...children.flat(Infinity).filter((child) => child != null && child !== false));
  return node;
};

export const startView = (root) => {
  const state = { trip: openTrip(), form: null, tab: 'plan', editing: null, message: null, shownDays: daysPerStep };
  let renders = 0;
  let rendering = false;
  let pointerDown = false;
  let moreDays = null;

  const render = (focusKey = document.activeElement?.dataset?.focus) => {
    renders += 1;
    rendering = true;
    moreDays?.disconnect();
    moreDays = null;
    root.replaceChildren(
      ...[state.message && h('p', { class: 'message', role: 'alert' }, state.message), currentScreen()].filter(Boolean),
    );
    rendering = false;
    if (focusKey) [...root.querySelectorAll('[data-focus]')].find((node) => node.dataset.focus === focusKey)?.focus();
  };

  const currentScreen = () => {
    if (state.form) return formScreen();
    return state.trip ? tripScreen() : startScreen();
  };

  const change = (apply) => {
    const trip = keepChange(apply, state.trip);
    state.message = trip ? null : notKept;
    if (trip) state.trip = trip;
    return Boolean(trip);
  };

  const openForm = () => {
    const { trip } = state;
    state.message = null;
    state.editing = null;
    state.form = {
      isNew: !trip,
      errors: {},
      draft: trip
        ? { name: trip.name, startsOn: trip.startsOn, endsOn: trip.endsOn, people: trip.people.map((person) => ({ ...person })) }
        : { name: '', startsOn: '', endsOn: '', people: Array.from({ length: minPeople }, () => ({ id: newId(), name: '' })) },
    };
    render('name');
    window.scrollTo(0, 0);
  };

  const closeForm = () => {
    state.form = null;
    state.message = null;
    render(state.trip ? 'change-trip' : 'start-trip');
  };

  // Empty start

  const startScreen = () =>
    h('div', { class: 'narrow start' },
      h('h1', {}, 'Trips'),
      h('p', { class: 'lead' }, 'Plan a trip together and split what it costs.'),
      h('section', { class: 'card empty' },
        h('h2', {}, 'No trip yet'),
        h('p', {}, `Set one up with its dates and ${minPeople} to ${maxPeople} people.`),
        h('button', { type: 'button', class: 'main', 'data-focus': 'start-trip', onclick: openForm }, 'Start a trip')),
      h('p', { class: 'note' }, 'The trip is kept in this browser only.'));

  // Set up the trip

  const submitForm = (event) => {
    event.preventDefault();
    const { form } = state;
    form.errors = checkTrip(form.draft, openTrip() ?? state.trip);
    if (Object.keys(form.errors).length) {
      render(null);
      (root.querySelector('[aria-invalid="true"]') ?? root.querySelector('[data-focus="add-person"]'))?.focus();
      return;
    }
    if (!change((trip) => withDetails(trip, form.draft))) {
      render(null);
      window.scrollTo(0, 0);
      return;
    }
    state.form = null;
    state.tab = 'plan';
    state.shownDays = daysPerStep;
    render('change-trip');
    window.scrollTo(0, 0);
  };

  const errorText = (id, text) => text && h('p', { class: 'error', id }, text);

  const dateField = (label, field) => {
    const { draft, errors } = state.form;
    const shown = h('span', { class: 'date-text', 'aria-hidden': 'true' });
    const show = () => {
      shown.textContent = draft[field] ? formatDayWithYear(draft[field]) : 'Pick a date';
      shown.classList.toggle('placeholder', !draft[field]);
    };
    const input = h('input', {
      type: 'date', id: field, value: draft[field], max: '9999-12-31', 'data-focus': field,
      'aria-invalid': errors[field] ? 'true' : null,
      'aria-describedby': errors[field] ? `${field}-error` : null,
      oninput: () => { draft[field] = input.value; show(); },
      onclick: () => { try { input.showPicker(); } catch { /* the browser opens its own */ } },
      // Typing a date shows the browser's own field, so half a date is visible.
      onkeydown: (event) => { if (/^\d$/.test(event.key)) box.classList.add('typing'); },
      onblur: () => box.classList.remove('typing'),
    });
    const box = h('div', { class: 'date' }, input, shown);
    show();
    return h('div', { class: 'field' }, h('label', { for: field }, label), box);
  };

  const formScreen = () => {
    const { draft, errors, isNew } = state.form;
    const count = h('span', { class: 'count' });
    const showCount = () => {
      const named = draft.people.filter(({ name }) => name.trim()).length;
      count.textContent = named ? ` · ${named} of ${maxPeople}` : ` · ${minPeople} to ${maxPeople}`;
    };
    showCount();

    const personRow = (person, index) => {
      const error = errors.person?.[person.id];
      return [
        h('div', { class: 'person' },
          h('input', {
            type: 'text', value: person.name, placeholder: 'Name', autocomplete: 'off',
            'aria-label': `Person ${index + 1}`, 'data-focus': `person-${person.id}`,
            'aria-invalid': error ? 'true' : null, 'aria-describedby': error ? `person-${person.id}-error` : null,
            oninput: (event) => { person.name = event.target.value; showCount(); },
          }),
          h('button', {
            type: 'button', class: 'take-off', 'aria-label': `Take ${person.name.trim() || `person ${index + 1}`} off`,
            onclick: () => {
              draft.people = draft.people.filter(({ id }) => id !== person.id);
              delete errors.people;
              render('add-person');
            },
          }, '×')),
        errorText(`person-${person.id}-error`, error),
      ];
    };

    const addPerson = () => {
      if (draft.people.length >= maxPeople) {
        errors.people = tooManyPeople;
        render('add-person');
        return;
      }
      const person = { id: newId(), name: '' };
      draft.people.push(person);
      delete errors.people;
      render(`person-${person.id}`);
    };

    return h('form', { class: 'narrow', novalidate: true, onsubmit: submitForm },
      h('header', { class: 'top' },
        h('h1', {}, isNew ? 'New trip' : 'Change trip'),
        h('button', { type: 'button', class: 'link', onclick: closeForm }, 'Cancel')),
      h('div', { class: 'field' },
        h('label', { for: 'name' }, 'Trip name'),
        h('input', {
          type: 'text', id: 'name', value: draft.name, placeholder: 'Ardennes weekend', autocomplete: 'off', 'data-focus': 'name',
          'aria-invalid': errors.name ? 'true' : null, 'aria-describedby': errors.name ? 'name-error' : null,
          oninput: (event) => { draft.name = event.target.value; },
        }),
        errorText('name-error', errors.name)),
      h('div', { class: 'dates' }, dateField('From', 'startsOn'), dateField('To', 'endsOn')),
      errorText('startsOn-error', errors.startsOn),
      errorText('endsOn-error', errors.endsOn),
      h('fieldset', {},
        h('legend', {}, 'People', count),
        draft.people.map(personRow),
        h('button', {
          type: 'button', class: 'quiet', 'data-focus': 'add-person', onclick: addPerson,
          'aria-describedby': errors.people ? 'people-error' : null,
        }, 'Add a person'),
        errorText('people-error', errors.people)),
      h('button', { type: 'submit', class: 'main' }, 'Save trip'),
      isNew && h('p', { class: 'note' }, 'The trip is kept in this browser only.'));
  };

  // The trip

  const tripScreen = () => {
    const { trip } = state;
    const panels = { plan: planTab, costs: costsTab, settle: settleTab };
    const pick = (tab) => {
      state.tab = tab;
      state.editing = null;
      render(`tab-${tab}`);
    };
    const onkeydown = (event) => {
      const step = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
      if (!step) return;
      event.preventDefault();
      const names = Object.keys(tabs);
      pick(names[(names.indexOf(state.tab) + step + names.length) % names.length]);
    };
    return h('div', { class: 'wide' },
      h('header', { class: 'top' },
        h('h1', {}, trip.name),
        h('button', { type: 'button', class: 'link', 'data-focus': 'change-trip', onclick: openForm }, 'Change trip')),
      h('p', { class: 'facts' }, `${formatRange(trip.startsOn, trip.endsOn)} · ${trip.people.length} people`),
      h('div', { class: 'tabs', role: 'tablist', onkeydown },
        Object.entries(tabs).map(([tab, label]) =>
          h('button', {
            type: 'button', role: 'tab', id: `tab-${tab}`, 'data-focus': `tab-${tab}`, 'aria-controls': 'panel',
            'aria-selected': String(tab === state.tab), tabindex: tab === state.tab ? '0' : '-1',
            onclick: () => pick(tab),
          }, label))),
      h('div', { role: 'tabpanel', id: 'panel', 'aria-labelledby': `tab-${state.tab}` }, panels[state.tab]()));
  };

  const emptyBox = (title, text) => h('section', { class: 'card empty' }, h('h2', {}, title), h('p', {}, text));
  const costsTab = () => emptyBox('No costs yet', 'Nobody owes anything yet.');
  const settleTab = () => emptyBox('Nothing to settle', 'Nobody owes anything.');

  // After a click that is still going on, so the page doesn't move away under the pointer.
  const afterClick = (action) => {
    if (!pointerDown) return setTimeout(action);
    const done = () => {
      document.removeEventListener('pointerup', done);
      document.removeEventListener('pointercancel', done);
      setTimeout(action);
    };
    document.addEventListener('pointerup', done);
    document.addEventListener('pointercancel', done);
  };

  const itemEditor = (day, item) => {
    const back = item ? `item-${item.id}` : `add-${day}`;
    let finished = false;
    const finish = (keep) => {
      finished = true;
      const text = input.value;
      const kept = !keep || !text.trim() || text.trim() === item?.text
        || change((trip) => (item ? changeItem(trip, item.id, text) : addItem(trip, day, text)));
      if (kept) state.editing = null;
      else state.editing.text = text;
    };
    const input = h('input', {
      type: 'text', value: state.editing.text ?? item?.text ?? '', autocomplete: 'off', 'data-focus': 'editor',
      'aria-label': item ? `Change ${item.text}` : `Add something on ${formatDay(day)}`,
      onkeydown: (event) => {
        if (event.isComposing || !['Enter', 'Escape'].includes(event.key)) return;
        event.preventDefault();
        finish(event.key === 'Enter');
        render(state.editing ? 'editor' : back);
      },
      onblur: () => {
        if (finished || rendering) return;
        finish(true);
        const seen = renders;
        afterClick(() => { if (renders === seen) render(); });
      },
    });
    return h('li', { class: 'row editing' }, input);
  };

  const dayCard = (day) => {
    const { trip, editing } = state;
    const items = itemsOn(trip, day);
    const adding = editing?.day === day && !editing.id;
    const edit = (id) => () => {
      state.editing = { day, id };
      render('editor');
    };
    return h('section', { class: 'day', 'data-day': day },
      h('h2', {}, formatDay(day)),
      h('ul', { class: 'card' },
        items.length === 0 && !adding && h('li', { class: 'row nothing' }, 'Nothing planned yet'),
        items.map((item) =>
          editing?.id === item.id
            ? itemEditor(day, item)
            : h('li', { class: 'row' },
                h('button', { type: 'button', class: 'text', 'data-focus': `item-${item.id}`, onclick: edit(item.id) }, item.text),
                h('button', {
                  type: 'button', class: 'remove', 'aria-label': `Remove ${item.text}`,
                  onclick: () => {
                    change((latest) => removeItem(latest, item.id));
                    state.editing = null;
                    render(`add-${day}`);
                  },
                }, '×'))),
        adding
          ? itemEditor(day, null)
          : h('li', { class: 'row' },
              h('button', { type: 'button', class: 'add', 'data-focus': `add-${day}`, onclick: edit() }, '+ Add something'))));
  };

  const planTab = () => {
    const total = countDays(state.trip);
    const grid = h('div', { class: 'days' }, daysOf(state.trip, 0, state.shownDays).map(dayCard));
    const hint = h('p', { class: 'hint' }, state.trip.dayItems.length > 0 && 'Tap a line to change it.');
    if (state.shownDays < total) {
      moreDays = new IntersectionObserver((entries) => {
        if (!entries.some((entry) => entry.isIntersecting)) return;
        const from = state.shownDays;
        state.shownDays += daysPerStep;
        grid.append(...daysOf(state.trip, from, state.shownDays).map(dayCard));
        // Observed again, so it also goes on when the end is still in view.
        moreDays.unobserve(hint);
        if (state.shownDays < total) moreDays.observe(hint);
      }, { rootMargin: '600px' });
      moreDays.observe(hint);
    }
    return h('div', {}, grid, hint);
  };

  document.addEventListener('pointerdown', () => { pointerDown = true; }, true);
  for (const name of ['pointerup', 'pointercancel']) document.addEventListener(name, () => { pointerDown = false; }, true);
  // Another tab changed the trip: show it, unless something is being typed here.
  window.addEventListener('storage', () => {
    state.trip = openTrip();
    if (!state.form && !state.editing) render();
  });

  render(null);
};
