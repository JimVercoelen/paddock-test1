import { describeCost } from './cost.js';
import { el } from './dom.js';
import { formatBalance, formatEuros } from './money.js';
import { settle } from './settle.js';
import { totalSpent, workOutBalances } from './split.js';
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

const spentCard = (costs) =>
  el(
    'p',
    { class: 'card spent' },
    el('span', { class: 'spent-label' }, 'Spent together'),
    ' ',
    el('strong', { class: 'spent-amount' }, formatEuros(totalSpent(costs))),
  );

const paymentRow = ({ from, to, cents }) =>
  el(
    'li',
    { class: 'row' },
    el('span', { class: 'row-text' }, el('strong', {}, from), el('span', { class: 'pays' }, ' pays '), el('strong', {}, to)),
    ' ',
    el('span', { class: 'row-amount' }, formatEuros(cents)),
  );

const settleSection = (payments) => {
  const count = payments.length;
  return el(
    'section',
    { class: 'section', 'aria-labelledby': 'settle-title' },
    el('div', { class: 'section-header' }, el('h2', { id: 'settle-title' }, 'To settle up')),
    ...(count === 0
      ? [el('p', { class: 'card nothing' }, 'Nothing to settle.')]
      : [
          el('ul', { class: 'card rows', 'aria-labelledby': 'settle-title' }, ...payments.map(paymentRow)),
          el('p', { class: 'field-note' }, count === 1 ? '1 payment settles everything.' : `${count} payments settle everything.`),
        ]),
  );
};

const balanceState = (balance) => {
  if (balance === 0) return { class: 'balance' };
  return balance > 0 ? { class: 'balance gets-back', word: 'gets back' } : { class: 'balance owes', word: 'owes' };
};

const balanceRow = ({ name, paid, share, balance }) => {
  const state = balanceState(balance);
  return el(
    'li',
    { class: 'row' },
    el('span', { class: 'initial', 'aria-hidden': 'true' }, [...name][0].toUpperCase()),
    el(
      'span',
      { class: 'row-text' },
      el('span', { class: 'row-title' }, name),
      ' ',
      el('span', { class: 'row-note' }, `Paid ${formatEuros(paid)} · share ${formatEuros(share)}`),
    ),
    ' ',
    el(
      'span',
      { class: state.class },
      el('span', { class: 'balance-amount' }, formatBalance(balance)),
      ...(state.word ? [' ', el('span', { class: 'balance-word' }, state.word)] : []),
    ),
  );
};

const balancesSection = (balances) =>
  el(
    'section',
    { class: 'section', 'aria-labelledby': 'balances-title' },
    el('div', { class: 'section-header' }, el('h2', { id: 'balances-title' }, 'Balances')),
    el('ul', { class: 'card rows', 'aria-labelledby': 'balances-title' }, ...balances.map(balanceRow)),
  );

export const tripPage = ({ trip, onChange, onAddCost, onOpenCost }) => {
  const balances = workOutBalances(trip);
  return el(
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
    ...(trip.costs.length ? [spentCard(trip.costs)] : []),
    el(
      'div',
      { class: 'columns' },
      costsSection({ trip, onAddCost, onOpenCost }),
      el('div', {}, settleSection(settle(balances)), balancesSection(balances)),
    ),
  );
};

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
