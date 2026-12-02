// The trip's Costs tab: the trip total and its costs newest first; tapping one opens it in the Cost form.
import { Avatar } from '../components/Avatar';
import { formatMoney } from '../money';
import { costsNewestFirst, joinedLabel } from '../trips/costs';
import { formatDayLong } from '../trips/plan';
import { tripTotalCents } from '../trips/trips';
import type { Cost, Trip } from '../trips/types';

type Props = {
  trip: Trip;
  onAdd: () => void;
  onOpen: (cost: Cost) => void;
};

export function CostsScreen({ trip, onAdd, onOpen }: Props) {
  const costs = costsNewestFirst(trip.costs);
  const noPeople = trip.people.length === 0;

  if (costs.length === 0) {
    return (
      <section className="empty-state compact" aria-labelledby="costs-empty-title">
        <div className="empty-icon" aria-hidden="true">
          €
        </div>
        <h2 id="costs-empty-title">No costs yet</h2>
        {noPeople ? (
          <p className="muted">Add the group on People first: a cost needs someone who paid.</p>
        ) : (
          <>
            <p className="muted">
              Add what someone paid for the group: the cabin, groceries, fuel. Everything is in
              euro.
            </p>
            <button type="button" className="button-primary empty-action" onClick={onAdd}>
              Add a cost
            </button>
          </>
        )}
      </section>
    );
  }

  const n = costs.length;
  return (
    <>
      <div className="total">
        <span>Trip total</span>
        <span className="amount amount-strong total-amount">
          {formatMoney(tripTotalCents(trip), trip.currency)}
        </span>
      </div>
      <p className="meta costs-count">
        {n === 1 ? '1 cost' : `${n} costs`} · tap one to edit or delete it
      </p>

      <ul className="card list" aria-label="Costs">
        {costs.map((cost) => {
          const payer = trip.people.find((p) => p.id === cost.paidBy);
          return (
            <li key={cost.id}>
              <button type="button" className="row row-button" onClick={() => onOpen(cost)}>
                {payer && <Avatar person={payer} />}
                <span className="grow">
                  <span className="row-title">{cost.what}</span>
                  <span className="meta">
                    {payer?.name ?? 'Someone'} paid · {joinedLabel(trip, cost)} ·{' '}
                    {formatDayLong(cost.date)}
                  </span>
                </span>
                <span className="amount amount-strong">
                  {formatMoney(cost.amountCents, trip.currency)}
                </span>
              </button>
            </li>
          );
        })}
      </ul>

      {/* Room under the last row, so "+ Add cost" never covers it. */}
      <div className="fab-spacer" aria-hidden="true" />

      <button type="button" className="button-primary fab" onClick={onAdd}>
        + Add cost
      </button>
    </>
  );
}
