// The Cost form: a page of its own (no tab bar) to add a cost or edit and delete one.
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Avatar } from '../components/Avatar';
import { Sheet } from '../components/Sheet';
import { formatMoney } from '../money';
import {
  addCost,
  amountInputText,
  deleteCost,
  inPeopleOrder,
  parseAmount,
  splitCost,
  today,
  updateCost,
  type CostErrors,
  type CostField,
  type CostInput,
} from '../trips/costs';
import type { Cost, Trip } from '../trips/types';

type Props = {
  trip: Trip;
  /** The cost being edited, or null for a new one. */
  cost: Cost | null;
  onChange: (trip: Trip) => void;
  /** Back to the Costs tab (after saving, deleting, or "‹ Costs"). */
  onDone: () => void;
};

export function CostFormScreen({ trip, cost, onChange, onDone }: Props) {
  const [what, setWhat] = useState(cost?.what ?? '');
  const [amount, setAmount] = useState(cost ? amountInputText(cost.amountCents) : '');
  const [paidBy, setPaidBy] = useState<string | null>(cost?.paidBy ?? null);
  // A new cost starts with everyone ticked.
  const [joined, setJoined] = useState<Set<string>>(
    () => new Set(cost ? cost.joinedBy : trip.people.map((p) => p.id)),
  );
  const [date, setDate] = useState(cost?.date ?? today());
  const [errors, setErrors] = useState<CostErrors>({});
  const [notFound, setNotFound] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);
  const headingRef = useRef<HTMLHeadingElement>(null);

  // A new page: start at its top, and tell screen readers where they are.
  useEffect(() => {
    document.documentElement.scrollTop = 0;
    headingRef.current?.focus();
  }, []);

  const cents = parseAmount(amount);
  const shares = splitCost(cents && cents > 0 ? cents : 0, inPeopleOrder(trip.people, joined));
  const errorCount = Object.keys(errors).length;

  function clear(field: CostField) {
    setErrors((now) => {
      if (!(field in now)) return now;
      const rest = { ...now };
      delete rest[field];
      return rest;
    });
  }

  function toggle(personId: string) {
    setJoined((now) => {
      const next = new Set(now);
      if (next.has(personId)) next.delete(personId);
      else next.add(personId);
      return next;
    });
    clear('joinedBy');
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    const input: CostInput = { what, amount, paidBy, joinedBy: [...joined], date };
    const result = cost ? updateCost(trip, cost.id, input) : addCost(trip, input);
    if (result.ok) {
      onChange(result.trip);
      onDone();
      return;
    }
    if ('errors' in result) setErrors(result.errors);
    else setNotFound(result.error);
  }

  const fieldError = (field: CostField) =>
    errors[field] ? (
      <p id={`cost-${field}-error`} className="error-text">
        {errors[field]}
      </p>
    ) : null;
  const invalid = (field: CostField) =>
    errors[field]
      ? { 'aria-invalid': true as const, 'aria-describedby': `cost-${field}-error` }
      : {};

  return (
    <main className="page">
      <header className="page-header">
        <button type="button" className="back" onClick={onDone}>
          ‹ Costs
        </button>
        <h1 ref={headingRef} tabIndex={-1}>
          {cost ? 'Edit cost' : 'New cost'}
        </h1>
        <p className="muted sub">{trip.name}</p>
      </header>

      <form onSubmit={submit} noValidate>
        {(errorCount > 0 || notFound) && (
          <p className="alert form-alert" role="alert">
            <b>
              {notFound ??
                (errorCount === 1
                  ? 'Fix 1 thing to save this cost.'
                  : `Fix ${errorCount} things to save this cost.`)}
            </b>
          </p>
        )}

        <div className="field">
          <label className="label" htmlFor="cost-what">
            What
          </label>
          <input
            id="cost-what"
            className={`input${errors.what ? ' input-error' : ''}`}
            value={what}
            onChange={(e) => {
              setWhat(e.target.value);
              clear('what');
            }}
            placeholder="e.g. Groceries"
            autoComplete="off"
            {...invalid('what')}
          />
          {fieldError('what')}
        </div>

        <div className="field">
          <label className="label" htmlFor="cost-amount">
            Amount
          </label>
          <div className="money-input">
            <span className="money-sign" aria-hidden="true">
              €
            </span>
            <input
              id="cost-amount"
              className={`input${errors.amount ? ' input-error' : ''}`}
              value={amount}
              onChange={(e) => {
                setAmount(e.target.value);
                clear('amount');
              }}
              inputMode="decimal"
              placeholder="0.00"
              autoComplete="off"
              {...invalid('amount')}
            />
          </div>
          {fieldError('amount')}
        </div>

        <fieldset className="field fieldset" {...invalid('paidBy')}>
          <legend className="label">Paid by</legend>
          <div className="chips">
            {trip.people.map((person) => (
              <label key={person.id} className={`chip${paidBy === person.id ? ' chip-on' : ''}`}>
                <input
                  type="radio"
                  name="cost-paid-by"
                  className="visually-hidden"
                  checked={paidBy === person.id}
                  onChange={() => {
                    setPaidBy(person.id);
                    clear('paidBy');
                  }}
                />
                {person.name}
              </label>
            ))}
          </div>
          {fieldError('paidBy')}
        </fieldset>

        <fieldset className="field fieldset joined-field" {...invalid('joinedBy')}>
          <legend className="label">Who joined</legend>
          <button
            type="button"
            className="link field-action"
            onClick={() => {
              setJoined(new Set(trip.people.map((p) => p.id)));
              clear('joinedBy');
            }}
          >
            Tick everyone
          </button>
          <ul className="card list">
            {trip.people.map((person) => {
              const share = shares.get(person.id);
              return (
                <li key={person.id}>
                  <label className="row check-row">
                    <input
                      type="checkbox"
                      className="check-box"
                      checked={joined.has(person.id)}
                      onChange={() => toggle(person.id)}
                    />
                    <Avatar person={person} />
                    <span className="grow row-title">{person.name}</span>
                    <span className="meta amount">
                      {share !== undefined && cents ? formatMoney(share, trip.currency) : ''}
                    </span>
                  </label>
                </li>
              );
            })}
          </ul>
          {fieldError('joinedBy')}
        </fieldset>

        <div className="field">
          <label className="label" htmlFor="cost-date">
            Date
          </label>
          <input
            id="cost-date"
            type="date"
            className={`input${errors.date ? ' input-error' : ''}`}
            value={date}
            onChange={(e) => {
              setDate(e.target.value);
              clear('date');
            }}
            {...invalid('date')}
          />
          {fieldError('date')}
        </div>

        <div className="sheet-actions">
          <button type="submit" className="button-primary block">
            Save cost
          </button>
          {cost && (
            <button
              type="button"
              className="button-danger-outline block"
              onClick={() => setDeleting(true)}
            >
              Delete cost
            </button>
          )}
        </div>
      </form>

      {cost && deleting && (
        <Sheet title={`Delete “${cost.what}”?`} onClose={() => setDeleting(false)}>
          <p className="muted sheet-text">It’s removed from the costs and the balances.</p>
          <div className="sheet-actions">
            <button
              type="button"
              className="button-danger block"
              onClick={() => {
                onChange(deleteCost(trip, cost.id));
                onDone();
              }}
            >
              Delete
            </button>
            <button type="button" className="button-ghost block" onClick={() => setDeleting(false)}>
              Keep it
            </button>
          </div>
        </Sheet>
      )}
    </main>
  );
}
