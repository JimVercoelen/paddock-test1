import { h, tripSummary } from '../dom.js';

const chip = (person) => h('li', { class: 'chip' },
  h('span', { class: 'chip-initial', 'aria-hidden': 'true' }, [...person.name][0].toLocaleUpperCase()),
  h('span', { class: 'chip-name' }, person.name),
);

// Trip in its simplest form: its name, its people and "No costs yet".
export const tripScreen = (app, trip) => {
  app.replaceChildren(h('div', { class: 'page' },
    h('a', { class: 'back', href: '#/' }, '‹ Trips'),
    h('header', { class: 'page-head' },
      h('h1', {}, trip.name),
      h('p', { class: 'page-sub' }, tripSummary(trip)),
    ),
    h('div', { class: 'section-head' }, h('h2', { class: 'section-title' }, 'People')),
    h('ul', { class: 'chips' }, trip.people.map(chip)),
    h('div', { class: 'section-head' }, h('h2', { class: 'section-title' }, 'Costs')),
    h('section', { class: 'card empty' },
      h('h2', { class: 'empty-title' }, 'No costs yet'),
      h('p', { class: 'empty-text' }, 'Add the first one as soon as someone pays for something.'),
    ),
  ));
};
