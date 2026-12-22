import { describeCost } from './cost.js';
import { el } from './dom.js';
import { formatEuros } from './money.js';
import { formatDates } from './trip.js';

const costRow = (cost, people, onOpen) => {
  const { payer, joined } = describeCost(cost, people);
  return el(
    'li',
    {},
    el(
      'button',
      { class: 'row', type: 'button', click: () => onOpen(cost) },
      el(
        'span',
        { class: 'row-text' },
        el('span', { class: 'row-title' }, cost.what),
        ' ',
        el('span', { class: 'row-note' }, `${payer} paid · ${joined}`),
      ),
      ' ',
      el('span', { class: 'row-amount' }, formatEuros(cost.cents)),
      el('span', { class: 'row-arrow', 'aria-hidden': 'true' }, '›'),
    ),
  );
};

const costsSection = ({ trip, onAddCost, onOpenCost }) => {
  const addButton = el('button', { class: 'button main', type: 'button', click: onAddCost }, 'Add a cost');
  const title = el('h2', { id: 'costs-title' }, 'Costs');
  if (trip.costs.length === 0) {
    return el(
      'section',
      { class: 'section', 'aria-labelledby': 'costs-title' },
      el('div', { class: 'section-header' }, title),
      el(
        'div',
        { class: 'card empty-message' },
        el('h3', {}, 'No costs yet'),
        el('p', { class: 'muted' }, 'Add the first one, and the page works out who owes whom.'),
        addButton,
      ),
    );
  }
  return el(
    'section',
    { class: 'section', 'aria-labelledby': 'costs-title' },
    el('div', { class: 'section-header' }, title, addButton),
    el(
      'ul',
      { class: 'card rows', 'aria-labelledby': 'costs-title' },
      ...trip.costs.map((cost) => costRow(cost, trip.people, onOpenCost)),
    ),
  );
};

export const tripPage = ({ trip, onChange, onAddCost, onOpenCost }) =>
  el(
    'div',
    { class: 'wide' },
    el(
      'header',
      { class: 'trip-header' },
      el(
        'div',
        {},
        el('h1', { tabindex: '-1' }, trip.name),
        el('p', { class: 'muted' }, formatDates(trip.start, trip.end)),
      ),
      el('button', { class: 'button', type: 'button', click: onChange }, 'Change trip'),
    ),
    el(
      'ul',
      { class: 'name-tags', 'aria-label': 'People' },
      ...trip.people.map((person) => el('li', { class: 'name-tag' }, person.name)),
    ),
    costsSection({ trip, onAddCost, onOpenCost }),
  );

export const unreadablePage = ({ onStart }) =>
  el(
    'div',
    { class: 'narrow' },
    el(
      'div',
      { class: 'card empty-message' },
      el('h1', { tabindex: '-1' }, "This trip can't be opened"),
      el(
        'p',
        { class: 'muted' },
        "What this browser kept of the trip can't be read, and it can't be brought back. You can start a new trip.",
      ),
      el('button', { class: 'button main', type: 'button', click: onStart }, 'Start a new trip'),
    ),
  );
