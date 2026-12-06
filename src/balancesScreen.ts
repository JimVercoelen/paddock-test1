// Balances and settle up (design TRP-2): the payments that make everyone even
// come first on a dark card ("Sam pays Lou €42.00"), the fewest possible; then
// each person with what they paid, their share and their balance (teal is
// owed, amber owes). With no costs, or when everyone is even, a teal
// "Everyone is even" card instead of the payments.
// Everything is worked out again from the trip each time the screen opens.
import { tripBalances } from './balances';
import type { Balance } from './balances';
import { el, initial } from './dom';
import { renderFrame } from './frame';
import { formatEuro } from './money';
import { settleUp } from './settle';
import type { Payment } from './settle';
import type { Trip } from './trip';

export interface BalancesOptions {
  trip: Trip;
  onBack: () => void;
}

/** The payments, or null when they can't be worked out (broken saved data). */
function payments(balances: readonly Balance[]): Payment[] | null {
  try {
    return settleUp(balances);
  } catch {
    return null;
  }
}

function evenCard(detail: string): HTMLElement {
  const card = el('section', 'total-card even-card');
  card.append(el('span', 'even-title', 'Everyone is even'), el('span', 'total-detail', detail));
  return card;
}

function paymentsCard(list: readonly Payment[], names: ReadonlyMap<string, string>): HTMLElement {
  const card = el('section', 'payments-card');
  card.append(el('h2', 'payments-label', list.length === 1 ? '1 payment to settle up' : `${list.length} payments to settle up`));
  const rows = el('ol', 'payments-list');
  for (const p of list) {
    const row = el('li', 'payment-row');
    row.append(
      el('span', 'payment-who', `${names.get(p.from) ?? '?'} pays ${names.get(p.to) ?? '?'}`),
      el('span', 'payment-amount money', formatEuro(p.amountCents)),
    );
    rows.append(row);
  }
  card.append(rows);
  return card;
}

function balanceRow(b: Balance, name: string): HTMLElement {
  const row = el('li', 'list-row balance-row');
  const avatar = el('span', 'initial', initial(name) || '?');
  avatar.setAttribute('aria-hidden', 'true');
  const main = el('span', 'list-row-main');
  main.append(
    el('span', 'balance-name', name),
    el('span', 'balance-detail', `Paid ${formatEuro(b.paidCents)} · Share ${formatEuro(b.shareCents)}`),
  );
  const state = b.balanceCents > 0 ? 'is-owed' : b.balanceCents < 0 ? 'owes' : 'is-even';
  const side = el('span', `balance-side ${state}`);
  side.append(
    el('span', 'balance-amount money', formatEuro(Math.abs(b.balanceCents))),
    el('span', 'balance-state', state === 'is-owed' ? 'is owed' : state === 'owes' ? 'owes' : 'even'),
  );
  row.append(avatar, main, side);
  return row;
}

export function renderBalances(options: BalancesOptions): HTMLElement {
  const { trip, onBack } = options;
  const names = new Map(trip.friends.map((f) => [f.id, f.name]));
  const balances = tripBalances(trip);
  const content: Node[] = [];

  if (trip.costs.length === 0) {
    content.push(evenCard('No costs yet, so nobody owes anything.'));
    return renderFrame({ title: 'Balances', back: { onBack }, content });
  }

  const list = payments(balances);
  if (list === null) {
    content.push(el('p', 'field-error', "The payments couldn't be worked out from this trip."));
  } else if (list.length === 0) {
    content.push(evenCard('Nobody needs to pay anyone.'));
  } else {
    content.push(paymentsCard(list, names));
  }

  content.push(el('h2', 'section-label balances-label', 'Each person'));
  const people = el('ul', 'list-card balance-list');
  for (const b of balances) people.append(balanceRow(b, names.get(b.friendId) ?? ''));
  content.push(people);

  return renderFrame({ title: 'Balances', back: { onBack }, content });
}
