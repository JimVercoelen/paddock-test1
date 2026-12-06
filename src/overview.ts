// The Trip overview, the home screen (design TRP-2): the trip total on a teal
// card, then every cost with its amount, the payer's initial and how many
// joined, and "See balances". Tapping a cost opens it to change. With no costs, a dashed
// "Add your first cost" card.
import { tripTotal } from './costs';
import { el, initial } from './dom';
import { renderFrame } from './frame';
import { formatEuro } from './money';
import type { Cost, Trip } from './trip';

export interface OverviewOptions {
  trip: Trip;
  /** False when the browser refused the last save: a warning shows. */
  saved: boolean;
  onAddCost: () => void;
  onOpenCost: (cost: Cost) => void;
  onFriends: () => void;
  onBalances: () => void;
}

function joinedLabel(n: number): string {
  return n === 1 ? '1 joined' : `${n} joined`;
}

export function renderOverview(options: OverviewOptions): HTMLElement {
  const { trip, saved, onAddCost, onOpenCost, onFriends, onBalances } = options;
  const names = new Map(trip.friends.map((f) => [f.id, f.name]));
  const content: Node[] = [];

  if (!saved) {
    content.push(el('p', 'field-error save-warning', "This browser didn't let the trip be saved on this device."));
  }

  const total = el('section', 'total-card');
  total.append(
    el('span', 'total-label', 'Trip total'),
    el('span', 'total-amount money', formatEuro(tripTotal(trip))),
    el('span', 'total-detail', `${trip.friends.length} friends · ${trip.costs.length === 1 ? '1 cost' : `${trip.costs.length} costs`}`),
  );
  const balances = el('button', 'total-link', 'See balances');
  balances.type = 'button';
  balances.addEventListener('click', onBalances);
  total.append(balances);
  content.push(total);

  const head = el('div', 'section-head');
  const friends = el('button', 'link-button', 'Friends');
  friends.type = 'button';
  friends.addEventListener('click', onFriends);
  head.append(el('h2', 'section-label', 'Costs'), friends);
  content.push(head);

  if (trip.costs.length === 0) {
    const empty = el('button', 'empty-card');
    empty.type = 'button';
    empty.append(el('span', 'empty-card-title', 'No costs yet'), el('span', 'empty-card-action', 'Add your first cost'));
    empty.addEventListener('click', onAddCost);
    content.push(empty);
  } else {
    const list = el('ul', 'list-card cost-list');
    for (const cost of trip.costs) {
      const payer = names.get(cost.paidBy) ?? '';
      const row = el('li', 'list-row cost-row');
      const open = el('button', 'cost-open');
      open.type = 'button';
      open.dataset.costId = cost.id;
      const avatar = el('span', 'initial', initial(payer) || '?');
      avatar.setAttribute('aria-hidden', 'true');
      const main = el('span', 'list-row-main');
      main.append(
        el('span', 'cost-what', cost.what),
        el('span', 'cost-detail', `${payer ? `${payer} paid` : 'Paid'} · ${joinedLabel(cost.joinedBy.length)}`),
      );
      const amount = Number.isSafeInteger(cost.amountCents) ? formatEuro(cost.amountCents) : '';
      open.append(avatar, main, el('span', 'cost-amount money', amount));
      open.addEventListener('click', () => onOpenCost(cost));
      row.append(open);
      list.append(row);
    }
    content.push(list);
  }

  return renderFrame({
    title: trip.name,
    content,
    mainButton: { label: 'Add a cost', onClick: onAddCost },
  });
}
