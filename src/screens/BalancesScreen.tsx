// The trip's Balances tab: who pays whom (with Mark as paid), each person's balance, and the
// paybacks made (with Undo). Everything is worked out again from costs and paybacks on each render.
import { useState } from 'react';
import { Avatar } from '../components/Avatar';
import { formatMoney } from '../money';
import {
  balances,
  isSquare,
  markAsPaid,
  paybacksNewestFirst,
  settleUp,
  undoPayback,
  type Payment,
} from '../trips/balances';
import { today } from '../trips/costs';
import { formatDayMonth } from '../trips/plan';
import { newId } from '../trips/trips';
import type { Currency, Person, Trip } from '../trips/types';

type Props = {
  trip: Trip;
  onChange: (trip: Trip) => void;
  onGoToCosts: () => void;
};

export function BalancesScreen({ trip, onChange, onGoToCosts }: Props) {
  // The payback just made with Mark as paid, for the "Marked as paid … Undo" line.
  const [justMarked, setJustMarked] = useState<string | null>(null);

  if (trip.costs.length === 0 && trip.paybacks.length === 0) {
    return (
      <section className="empty-state compact" aria-labelledby="balances-empty-title">
        <div className="empty-icon" aria-hidden="true">
          =
        </div>
        <h2 id="balances-empty-title">Nothing to settle yet</h2>
        <p className="muted">
          Once you add costs, you’ll see what each person is owed or owes, and who pays whom.
        </p>
        <button type="button" className="button-ghost empty-action" onClick={onGoToCosts}>
          Go to costs
        </button>
      </section>
    );
  }

  const all = balances(trip);
  const payments = settleUp(trip, all);
  const square = isSquare(all);
  const people = new Map(trip.people.map((p) => [p.id, p]));
  const name = (id: string) => people.get(id)?.name ?? 'Someone';
  const money = (cents: number) => formatMoney(cents, trip.currency);
  const largest = Math.max(0, ...[...all.values()].map(Math.abs));
  const marked = trip.paybacks.find((p) => p.id === justMarked) ?? null;
  const paybacks = paybacksNewestFirst(trip.paybacks);

  function pay(payment: Payment, clicks: number) {
    // The second click of a double click lands on the next payment, which moved up under the
    // pointer once the first one was marked: only the first click counts.
    if (clicks > 1) return;
    const id = newId();
    onChange(markAsPaid(trip, payment, today(), id));
    setJustMarked(id);
  }

  function undo(paybackId: string) {
    onChange(undoPayback(trip, paybackId));
    if (paybackId === justMarked) setJustMarked(null);
  }

  return (
    <>
      {marked && (
        <div className="ok marked-banner" role="status">
          <span>
            <b>Marked as paid:</b> {name(marked.from)} → {name(marked.to)}{' '}
            {money(marked.amountCents)}
          </span>
          <button type="button" className="link" onClick={() => undo(marked.id)}>
            Undo
          </button>
        </div>
      )}

      {square ? (
        <section className="ok square" aria-labelledby="square-title">
          <div className="square-check" aria-hidden="true">
            ✓
          </div>
          <h2 id="square-title" className="square-title">
            Everyone is square
          </h2>
          <p>{squareLine(trip.paybacks.length)}</p>
        </section>
      ) : (
        <section aria-labelledby="who-pays-whom-title">
          <h2 id="who-pays-whom-title" className="section-title">
            Who pays whom
          </h2>
          <ul className="card list" aria-label="Who pays whom">
            {payments.map((payment) => (
              <li key={`${payment.from}-${payment.to}`} className="row">
                {people.has(payment.from) && <Avatar person={people.get(payment.from)!} />}
                <span className="grow">
                  <span className="row-title">
                    {name(payment.from)}
                    <span className="arrow" aria-hidden="true">
                      →
                    </span>
                    <span className="visually-hidden"> to </span>
                    {name(payment.to)}
                  </span>
                  <span className="amount amount-strong">{money(payment.amountCents)}</span>
                </span>
                <button
                  type="button"
                  className="button-primary small"
                  onClick={(e) => pay(payment, e.detail)}
                >
                  Mark as paid
                </button>
              </li>
            ))}
          </ul>
          <p className="hint">
            {payments.length === 1
              ? '1 payment left to settle everyone up'
              : `${payments.length} payments left to settle everyone up`}
          </p>
        </section>
      )}

      <section aria-labelledby="balances-title">
        <h2 id="balances-title" className="section-title">
          Balances
        </h2>
        <ul className="card list" aria-label="Balances">
          {trip.people.map((person) => (
            <BalanceRow
              key={person.id}
              person={person}
              cents={all.get(person.id) ?? 0}
              largest={largest}
              currency={trip.currency}
            />
          ))}
        </ul>
      </section>

      {paybacks.length > 0 && (
        <section aria-labelledby="paybacks-title">
          <h2 id="paybacks-title" className="section-title">
            Paybacks made
          </h2>
          <ul className="card list" aria-label="Paybacks made">
            {paybacks.map((payback) => (
              <li key={payback.id} className="row">
                <span className="pill pill-paid">Paid</span>
                <span className="grow">
                  <span className="row-title">
                    {name(payback.from)}
                    <span className="arrow" aria-hidden="true">
                      →
                    </span>
                    <span className="visually-hidden"> to </span>
                    {name(payback.to)}
                  </span>
                  <span className="meta">
                    {money(payback.amountCents)} · {formatDayMonth(payback.date)}
                  </span>
                </span>
                <button type="button" className="link" onClick={() => undo(payback.id)}>
                  Undo
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}

function squareLine(paybacks: number): string {
  if (paybacks === 0) return 'Nobody owes anything.';
  if (paybacks === 1) return 'The payment is marked as paid.';
  return `All ${paybacks} payments are marked as paid.`;
}

function BalanceRow(props: { person: Person; cents: number; largest: number; currency: Currency }) {
  const { person, cents, largest, currency } = props;
  const kind = cents > 0 ? 'gets-back' : cents < 0 ? 'owes' : 'settled';
  const label = cents > 0 ? 'gets back' : cents < 0 ? 'owes' : 'settled';
  const amount = (cents > 0 ? '+' : '') + formatMoney(cents, currency);
  const width = largest > 0 ? Math.round((Math.abs(cents) / largest) * 100) : 0;
  return (
    <li className="row">
      <Avatar person={person} />
      <span className="grow">
        <span className="balance-line">
          <span className="row-title">{person.name}</span>
          <span className={`amount amount-strong amount-${kind}`}>{amount}</span>
        </span>
        <span className="meta">{label}</span>
        <span className="bar" aria-hidden="true">
          <i className={`bar-fill bar-${kind}`} style={{ width: `${width}%` }} />
        </span>
      </span>
    </li>
  );
}
