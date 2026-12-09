import { andList, checkPersonName, costLine, costsOf } from '../costCheck.js';
import { h, plural, setFieldError, tripSummary } from '../dom.js';
import { formatCents } from '../money.js';
import { maxPeople, minPeople } from '../newTripCheck.js';
import { costHash, go, settleHash } from '../router.js';

const initial = (name) => [...name][0].toLocaleUpperCase();

const chip = (person) => h('li', { class: 'chip' },
  h('span', { class: 'chip-initial', 'aria-hidden': 'true' }, initial(person.name)),
  h('span', { class: 'chip-name' }, person.name),
);

const costRow = (trip, cost) => h('li', {},
  h('a', { class: 'row row-link', href: costHash(trip.id, cost.id) },
    h('span', { class: 'row-main' },
      h('span', { class: 'row-title' }, cost.what),
      h('span', { class: 'row-sub' }, costLine(trip, cost)),
    ),
    h('span', { class: 'amount' }, formatCents(cost.amountCents)),
    h('span', { class: 'row-arrow', 'aria-hidden': 'true' }, '›'),
  ),
);

const costsSection = (trip) => {
  const total = trip.costs.reduce((sum, c) => sum + c.amountCents, 0);
  return h('section', { 'aria-label': 'Costs' },
    h('div', { class: 'section-head' }, h('h2', { class: 'section-title' }, 'Costs')),
    trip.costs.length
      ? h('ul', { class: 'card list' },
        trip.costs.map((c) => costRow(trip, c)),
        h('li', { class: 'row row-total' },
          h('span', { class: 'row-main row-title' }, 'Total'),
          h('span', { class: 'amount' }, formatCents(total)),
        ),
      )
      : h('div', { class: 'card empty' },
        h('h2', { class: 'empty-title' }, 'No costs yet'),
        h('p', { class: 'empty-text' }, 'Add the first one as soon as someone pays for something.'),
      ),
    h('div', { class: 'buttons' },
      h('button', { class: 'btn btn-main', type: 'button', onclick: () => go(costHash(trip.id)) }, 'Add a cost'),
      h('button', { class: 'btn btn-second', type: 'button', onclick: () => go(settleHash(trip.id)) }, 'Settle up'),
    ),
  );
};

const blockedNote = (person, costs) => h('li', { class: 'note', role: 'status' },
  h('p', { class: 'ask-title' }, `${person.name} can't be removed yet.`),
  h('p', { class: 'ask-text' },
    `${person.name} paid for or joined ${plural(costs.length, 'cost')}: ${andList(costs.map((c) => c.what))}. ` +
    `Change ${costs.length === 1 ? 'it' : 'those'} first.`),
);

// Trip: its name, its people (editable) and its costs with their total.
export const tripScreen = (app, store, tripId) => {
  let editing = false;
  let adding = false;
  let blocked = null;
  let costsHolder;

  const trip = () => store.trip(tripId);

  const startAdding = () => {
    editing = true;
    adding = true;
    blocked = null;
    render();
    app.querySelector('#new-person')?.focus();
  };

  const addButton = (people) => (people.length + (adding ? 1 : 0) >= maxPeople
    ? null
    : h('button', { class: 'btn-add', type: 'button', onclick: startAdding }, '+ Add person'));

  const nameRow = (person, index, people) => {
    const errorId = `person-error-${index}`;
    const input = h('input', {
      class: 'field', type: 'text', value: person.name, 'aria-label': `Person ${index + 1}`, autocomplete: 'off',
      onchange: () => {
        const current = trip().people.find((p) => p.id === person.id);
        const result = checkPersonName(trip(), input.value, person.id);
        if (!result.ok && !result.name) {
          // An empty name brings the old one back.
          input.value = current.name;
          setFieldError(input, errorId, '');
          return;
        }
        setFieldError(input, errorId, result.error);
        if (!result.ok) return;
        input.value = result.name;
        store.renamePerson(tripId, person.id, result.name);
        // Only the costs show the name while editing; the fields keep their focus.
        costsHolder.replaceChildren(costsSection(trip()));
      },
    });
    const row = h('li', { class: 'row row-edit' },
      h('div', { class: 'row-field' }, input),
      people.length > minPeople
        ? h('button', {
          class: 'link link-danger', type: 'button', 'aria-label': `Remove ${person.name}`,
          onclick: () => {
            if (store.removePerson(tripId, person.id)) blocked = null;
            else blocked = person.id;
            render();
          },
        }, 'Remove')
        : null,
    );
    return blocked === person.id ? [row, blockedNote(person, costsOf(trip(), person.id))] : row;
  };

  const newPersonRow = () => {
    const input = h('input', {
      class: 'field', type: 'text', id: 'new-person', placeholder: 'Name', 'aria-label': 'New person', autocomplete: 'off',
      onchange: () => {
        const result = checkPersonName(trip(), input.value);
        if (!result.name) return setFieldError(input, 'new-person-error', '');
        setFieldError(input, 'new-person-error', result.error);
        if (!result.ok) return;
        store.addPerson(tripId, result.name);
        adding = false;
        render();
      },
    });
    return h('li', { class: 'row row-edit' }, h('div', { class: 'row-field' }, input));
  };

  const peopleSection = (current) => {
    const head = h('div', { class: 'section-head' },
      h('h2', { class: 'section-title' }, 'People'),
      h('button', {
        class: 'link', type: 'button',
        onclick: () => {
          // Keep a name that is still being typed.
          document.activeElement?.blur?.();
          // A refused name stays with its message instead of vanishing.
          const wrong = editing && app.querySelector('.field-wrong');
          if (wrong) return wrong.focus();
          editing = !editing;
          adding = false;
          blocked = null;
          render();
        },
      }, editing ? 'Done' : 'Edit'),
    );
    if (!editing) {
      const add = addButton(current.people);
      return h('section', { 'aria-label': 'People' }, head,
        h('ul', { class: 'chips' }, current.people.map(chip), add ? h('li', { class: 'chip-add' }, add) : null));
    }
    const add = addButton(current.people);
    return h('section', { 'aria-label': 'People' }, head,
      h('ul', { class: 'card list' },
        current.people.map((p, i, all) => nameRow(p, i, all)),
        adding ? newPersonRow() : null,
        add ? h('li', { class: 'row' }, add) : null,
      ));
  };

  const render = () => {
    const current = trip();
    costsHolder = h('div', {}, costsSection(current));
    app.replaceChildren(h('div', { class: 'page' },
      h('a', { class: 'back', href: '#/' }, '‹ Trips'),
      h('header', { class: 'page-head' },
        h('h1', {}, current.name),
        h('p', { class: 'page-sub' }, tripSummary(current)),
      ),
      peopleSection(current),
      costsHolder,
    ));
  };

  render();
};
