import { h } from '../dom.js';
import { formatCents } from '../money.js';
import { tripHash } from '../router.js';
import { balances, settlePayments } from '../settle.js';

const initial = (name) => [...name][0].toLocaleUpperCase();

const paymentRow = (nameOf, payment) => h('li', { class: 'row' },
  h('span', { class: 'row-main row-pay' },
    h('span', { class: 'row-title' }, nameOf(payment.from)),
    h('span', { class: 'pay-word' }, ' pays '),
    h('span', { class: 'row-title' }, nameOf(payment.to)),
  ),
  h('span', { class: 'amount' }, formatCents(payment.cents)),
);

const balanceRow = (nameOf, { personId, cents }) => {
  const kind = cents > 0 ? 'plus' : cents < 0 ? 'minus' : 'even';
  const sign = cents > 0 ? '+' : cents < 0 ? '−' : '';
  const word = cents > 0 ? 'gets back' : cents < 0 ? 'owes' : 'even';
  const name = nameOf(personId);
  return h('li', { class: 'row' },
    h('span', { class: 'chip-initial', 'aria-hidden': 'true' }, initial(name)),
    h('span', { class: 'row-main' },
      h('span', { class: 'row-title' }, name),
      h('span', { class: 'row-sub' }, word),
    ),
    h('span', { class: `amount amount-${kind}` }, `${sign}${formatCents(Math.abs(cents))}`),
  );
};

// Settle up: the fewest payments, biggest first, then each person's balance.
export const settleUp = (app, trip) => {
  const nameOf = (id) => trip.people.find((p) => p.id === id)?.name ?? '';
  const list = balances(trip);
  const payments = settlePayments(list);
  const count = payments.length;

  app.replaceChildren(h('div', { class: 'page' },
    h('a', { class: 'back', href: tripHash(trip.id) }, `‹ ${trip.name}`),
    h('header', { class: 'page-head' },
      h('h1', {}, 'Settle up'),
      count ? h('p', { class: 'page-sub' }, `${count} ${count === 1 ? 'payment settles' : 'payments settle'} everything.`) : null,
    ),
    count
      ? h('section', { 'aria-label': 'Who pays whom' },
        h('div', { class: 'section-head' }, h('h2', { class: 'section-title' }, 'Who pays whom')),
        h('ul', { class: 'card list' }, payments.map((p) => paymentRow(nameOf, p))),
      )
      : h('div', { class: 'card empty', role: 'status' },
        h('div', { class: 'empty-sign', 'aria-hidden': 'true' }, '✓'),
        h('h2', { class: 'empty-title' }, 'Nothing to settle'),
        h('p', { class: 'empty-text' }, 'Nobody owes anyone anything.'),
      ),
    h('section', { 'aria-label': 'Balances' },
      h('div', { class: 'section-head' }, h('h2', { class: 'section-title' }, 'Balances')),
      h('ul', { class: 'card list' }, list.map((b) => balanceRow(nameOf, b))),
    ),
  ));
};
