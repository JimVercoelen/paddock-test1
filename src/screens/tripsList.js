import { h, plural, tripSummary } from '../dom.js';
import { go } from '../router.js';

const deviceNote = () => h('p', { class: 'foot-note' }, 'Trips are kept on this device only.');

const header = () => h('header', { class: 'page-head' },
  h('h1', {}, 'Trips'),
  h('p', { class: 'page-sub' }, 'Who paid what, and who owes whom.'),
);

const emptyMessage = () => h('section', { class: 'card empty' },
  h('div', { class: 'empty-sign', 'aria-hidden': 'true' }, '€'),
  h('h2', { class: 'empty-title' }, 'No trips yet'),
  h('p', { class: 'empty-text' }, 'Start one for your weekend away, add the costs as you go, and see who owes whom at the end.'),
  h('button', { class: 'btn btn-main btn-fit', type: 'button', onclick: () => go('#/new') }, 'Start a trip'),
);

const tripRow = (trip) => h('li', {},
  h('a', { class: 'row row-link', href: `#/trip/${encodeURIComponent(trip.id)}` },
    h('span', { class: 'row-main' },
      h('span', { class: 'row-title' }, trip.name),
      h('span', { class: 'row-sub' }, tripSummary(trip)),
    ),
    h('span', { class: 'row-arrow', 'aria-hidden': 'true' }, '›'),
  ),
);

const deleteText = (trip) => {
  const people = plural(trip.people.length, 'person', 'people');
  return trip.costs.length
    ? `Its ${people} and ${plural(trip.costs.length, 'cost')} are gone for good.`
    : `Its ${people} are gone for good.`;
};

export const tripsList = (app, store) => {
  let editing = false;
  let asking = null;

  const editRow = (trip) => {
    if (asking === trip.id) {
      return h('li', { class: 'ask' },
        h('p', { class: 'ask-title' }, `Delete "${trip.name}"?`),
        h('p', { class: 'ask-text' }, deleteText(trip)),
        h('div', { class: 'ask-buttons' },
          h('button', { class: 'btn btn-second', type: 'button', onclick: () => { asking = null; render(); } }, 'Keep it'),
          h('button', { class: 'btn btn-danger', type: 'button', onclick: () => { store.deleteTrip(trip.id); asking = null; render(); } }, 'Delete trip'),
        ),
      );
    }
    const input = h('input', {
      class: 'field', type: 'text', value: trip.name, 'aria-label': 'Trip name',
      onchange: () => {
        const name = input.value.trim();
        if (name) store.renameTrip(trip.id, name);
        else input.value = store.trip(trip.id).name;
      },
    });
    return h('li', { class: 'row row-edit' },
      input,
      h('button', { class: 'link link-danger', type: 'button', onclick: () => { asking = trip.id; render(); } }, 'Delete'),
    );
  };

  const render = () => {
    const trips = store.trips();
    if (!trips.length) editing = false;
    app.replaceChildren(h('div', { class: 'page' },
      header(),
      trips.length
        ? [
          h('div', { class: 'section-head' },
            h('h2', { class: 'section-title' }, 'Your trips'),
            h('button', {
              class: 'link', type: 'button',
              onclick: () => {
                // Keep a rename that is still being typed.
                document.activeElement?.blur?.();
                editing = !editing;
                asking = null;
                render();
              },
            }, editing ? 'Done' : 'Edit'),
          ),
          h('ul', { class: 'card list' }, trips.map(editing ? editRow : tripRow)),
          editing ? null : h('button', { class: 'btn btn-main', type: 'button', onclick: () => go('#/new') }, 'Start a trip'),
        ]
        : emptyMessage(),
      deviceNote(),
    ));
  };

  render();
};
