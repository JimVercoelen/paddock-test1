// The trip's Plan tab: its dates, and places and activities grouped by day, added and edited in the Plan item form.
import { useCallback, useState, type FormEvent } from 'react';
import { RowMenu } from '../components/RowMenu';
import { Sheet } from '../components/Sheet';
import {
  addPlanItem,
  deletePlanItem,
  formatDateRange,
  formatDayLong,
  formatDayShort,
  groupPlanItems,
  setTripDates,
  tripDatesError,
  tripDays,
  updatePlanItem,
  type PlanItemInput,
} from '../trips/plan';
import type { PlanItem, Trip } from '../trips/types';

type Props = {
  trip: Trip;
  onChange: (trip: Trip) => void;
};

type Editing = { mode: 'add' } | { mode: 'edit'; item: PlanItem };

/** The trip's dates and its places and activities, grouped by day with "No day yet" last. */
export function PlanScreen({ trip, onChange }: Props) {
  const [editing, setEditing] = useState<Editing | null>(null);
  const [deleting, setDeleting] = useState<PlanItem | null>(null);
  const [changingDates, setChangingDates] = useState(false);
  const [menuFor, setMenuFor] = useState<string | null>(null);
  const closeMenu = useCallback(() => setMenuFor(null), []);

  const hasDates = trip.startDate !== null && trip.endDate !== null;
  const groups = groupPlanItems(trip.planItems);
  const empty = trip.planItems.length === 0;

  return (
    <>
      {hasDates ? (
        <div className="card list">
          <div className="row">
            <div className="grow">
              <span className="meta">Dates</span>
              <span className="row-title">{formatDateRange(trip)}</span>
            </div>
            <button
              type="button"
              className="link"
              aria-label="Change dates"
              onClick={() => setChangingDates(true)}
            >
              Change
            </button>
          </div>
        </div>
      ) : (
        <section aria-labelledby="plan-dates-title">
          <h2 id="plan-dates-title" className="section-title">
            Dates
          </h2>
          <DatesFields trip={trip} onChange={onChange} />
        </section>
      )}

      {empty ? (
        <section className="empty-state compact" aria-labelledby="plan-empty-title">
          <div className="empty-icon" aria-hidden="true">
            ⚑
          </div>
          <h2 id="plan-empty-title">Nothing planned yet</h2>
          <p className="muted">
            Add where you’re staying, places to see and things to do. A day is optional.
          </p>
          <button
            type="button"
            className="button-primary empty-action"
            onClick={() => setEditing({ mode: 'add' })}
          >
            Add place or activity
          </button>
        </section>
      ) : (
        groups.map((group) => {
          const heading = group.day ? formatDayLong(group.day) : 'No day yet';
          const headingId = `plan-day-${group.day ?? 'none'}`;
          return (
            <section key={headingId} aria-labelledby={headingId}>
              <h2 id={headingId} className="section-title">
                {heading}
              </h2>
              <ul className="card list" aria-labelledby={headingId}>
                {group.items.map((item) => (
                  <li key={item.id} className="row plan-row">
                    <div className="grow">
                      <span className="row-title">{item.title}</span>
                      {item.note && <span className="meta">{item.note}</span>}
                    </div>
                    <span className={`pill pill-${item.kind}`}>
                      {item.kind === 'place' ? 'Place' : 'Activity'}
                    </span>
                    <RowMenu
                      buttonLabel={`More for ${item.title}`}
                      menuLabel={item.title}
                      open={menuFor === item.id}
                      onToggle={() => setMenuFor((id) => (id === item.id ? null : item.id))}
                      onClose={closeMenu}
                      items={[
                        {
                          label: 'Edit',
                          onSelect: () => {
                            setMenuFor(null);
                            setEditing({ mode: 'edit', item });
                          },
                        },
                        {
                          label: 'Delete',
                          danger: true,
                          onSelect: () => {
                            setMenuFor(null);
                            setDeleting(item);
                          },
                        },
                      ]}
                    />
                  </li>
                ))}
              </ul>
            </section>
          );
        })
      )}

      {/* Room under the last row, so "+ Add" never covers its ⋯ button. */}
      {!empty && <div className="fab-spacer" aria-hidden="true" />}

      {!empty && (
        <button
          type="button"
          className="button-primary fab"
          aria-label="Add place or activity"
          onClick={() => setEditing({ mode: 'add' })}
        >
          + Add
        </button>
      )}

      {editing && (
        <PlanItemSheet
          trip={trip}
          item={editing.mode === 'edit' ? editing.item : null}
          onClose={() => setEditing(null)}
          onSave={(input) => {
            const result =
              editing.mode === 'edit'
                ? updatePlanItem(trip, editing.item.id, input)
                : addPlanItem(trip, input);
            if (!result.ok) return result.error;
            onChange(result.trip);
            setEditing(null);
            return null;
          }}
        />
      )}

      {deleting && (
        <Sheet title={`Delete “${deleting.title}”?`} onClose={() => setDeleting(null)}>
          <p className="muted sheet-text">It’s removed from the plan.</p>
          <div className="sheet-actions">
            <button
              type="button"
              className="button-danger block"
              onClick={() => {
                onChange(deletePlanItem(trip, deleting.id));
                setDeleting(null);
              }}
            >
              Delete
            </button>
            <button type="button" className="button-ghost block" onClick={() => setDeleting(null)}>
              Keep it
            </button>
          </div>
        </Sheet>
      )}

      {changingDates && (
        <DatesSheet
          trip={trip}
          onClose={() => setChangingDates(false)}
          onSave={(updated) => {
            onChange(updated);
            setChangingDates(false);
          }}
        />
      )}
    </>
  );
}

/**
 * From and To, saved as soon as each is picked, while the trip has no full dates yet.
 * A To before From is shown as an error and not saved.
 */
function DatesFields({ trip, onChange }: Props) {
  const [start, setStart] = useState(trip.startDate ?? '');
  const [end, setEnd] = useState(trip.endDate ?? '');
  const [error, setError] = useState<string | null>(null);

  function update(nextStart: string, nextEnd: string) {
    setStart(nextStart);
    setEnd(nextEnd);
    const result = setTripDates(trip, nextStart, nextEnd);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    setError(null);
    onChange(result.trip);
  }

  return (
    <DateInputs
      idPrefix="plan-dates"
      start={start}
      end={end}
      error={error}
      onStart={(v) => update(v, end)}
      onEnd={(v) => update(start, v)}
    />
  );
}

function DatesSheet({
  trip,
  onClose,
  onSave,
}: {
  trip: Trip;
  onClose: () => void;
  onSave: (trip: Trip) => void;
}) {
  const [start, setStart] = useState(trip.startDate ?? '');
  const [end, setEnd] = useState(trip.endDate ?? '');
  const [error, setError] = useState<string | null>(null);

  function submit(event: FormEvent) {
    event.preventDefault();
    const result = setTripDates(trip, start, end);
    if (result.ok) onSave(result.trip);
    else setError(result.error);
  }

  return (
    <Sheet title="Trip dates" onClose={onClose}>
      <form onSubmit={submit} noValidate>
        <DateInputs
          idPrefix="sheet-dates"
          start={start}
          end={end}
          error={error}
          onStart={(v) => {
            setStart(v);
            setError(tripDatesError(v, end));
          }}
          onEnd={(v) => {
            setEnd(v);
            setError(tripDatesError(start, v));
          }}
        />
        <div className="sheet-actions">
          <button type="submit" className="button-primary block">
            Save
          </button>
          <button type="button" className="button-ghost block" onClick={onClose}>
            Cancel
          </button>
        </div>
      </form>
    </Sheet>
  );
}

function DateInputs({
  idPrefix,
  start,
  end,
  error,
  onStart,
  onEnd,
}: {
  idPrefix: string;
  start: string;
  end: string;
  error: string | null;
  onStart: (value: string) => void;
  onEnd: (value: string) => void;
}) {
  const errorId = `${idPrefix}-error`;
  return (
    <div className="field">
      <div className="inline">
        <div className="grow">
          <label className="label" htmlFor={`${idPrefix}-from`}>
            From
          </label>
          <input
            id={`${idPrefix}-from`}
            type="date"
            className="input"
            value={start}
            onChange={(e) => onStart(e.target.value)}
          />
        </div>
        <div className="grow">
          <label className="label" htmlFor={`${idPrefix}-to`}>
            To
          </label>
          <input
            id={`${idPrefix}-to`}
            type="date"
            className={`input${error ? ' input-error' : ''}`}
            value={end}
            min={start || undefined}
            onChange={(e) => onEnd(e.target.value)}
            aria-invalid={error ? true : undefined}
            aria-describedby={error ? errorId : undefined}
          />
        </div>
      </div>
      {error && (
        <p id={errorId} className="error-text" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}

/** The design's Plan item form: place or activity, what, an optional day, a note. */
function PlanItemSheet({
  trip,
  item,
  onClose,
  onSave,
}: {
  trip: Trip;
  item: PlanItem | null;
  onClose: () => void;
  /** Returns the error to show, or null when saved. */
  onSave: (input: PlanItemInput) => string | null;
}) {
  const [kind, setKind] = useState<PlanItem['kind']>(item?.kind ?? 'place');
  const [title, setTitle] = useState(item?.title ?? '');
  const [day, setDay] = useState<string | null>(item?.day ?? null);
  const [note, setNote] = useState(item?.note ?? '');
  const [error, setError] = useState<string | null>(null);

  // The trip's days; an item's own day stays pickable even when the dates moved away from it.
  const days = tripDays(trip);
  if (item?.day && !days.includes(item.day)) {
    days.push(item.day);
    days.sort();
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    setError(onSave({ kind, title, day, note }));
  }

  return (
    <Sheet title={item ? 'Edit plan item' : 'Add to the plan'} onClose={onClose}>
      <form onSubmit={submit} noValidate>
        <div className="field">
          <div className="seg" role="radiogroup" aria-label="Kind">
            {(['place', 'activity'] as const).map((k) => (
              <label key={k} className={`seg-option${kind === k ? ' seg-on' : ''}`}>
                <input
                  type="radio"
                  name="plan-kind"
                  className="visually-hidden"
                  checked={kind === k}
                  onChange={() => setKind(k)}
                />
                {k === 'place' ? 'Place' : 'Activity'}
              </label>
            ))}
          </div>
        </div>

        <div className="field">
          <label className="label" htmlFor="plan-item-title">
            What
          </label>
          <input
            id="plan-item-title"
            className={`input${error ? ' input-error' : ''}`}
            value={title}
            onChange={(e) => {
              setTitle(e.target.value);
              setError(null);
            }}
            placeholder={kind === 'place' ? 'e.g. Château de La Roche' : 'e.g. Kayak the Ourthe'}
            aria-invalid={error ? true : undefined}
            aria-describedby={error ? 'plan-item-error' : undefined}
            autoComplete="off"
            data-autofocus
          />
          {error && (
            <p id="plan-item-error" className="error-text" role="alert">
              {error}
            </p>
          )}
        </div>

        <fieldset className="field fieldset">
          <legend className="label">
            Day <span className="optional">(optional)</span>
          </legend>
          <div className="chips">
            <DayChip label="No day" checked={day === null} onPick={() => setDay(null)} />
            {days.map((d) => (
              <DayChip
                key={d}
                label={formatDayShort(d)}
                checked={day === d}
                onPick={() => setDay(d)}
              />
            ))}
          </div>
          {days.length === 0 && <p className="hint">Set the trip dates to pick a day.</p>}
        </fieldset>

        <div className="field">
          <label className="label" htmlFor="plan-item-note">
            Note <span className="optional">(optional)</span>
          </label>
          <input
            id="plan-item-note"
            className="input"
            value={note}
            onChange={(e) => {
              setNote(e.target.value);
              setError(null);
            }}
            autoComplete="off"
          />
        </div>

        <button type="submit" className="button-primary block">
          {item ? 'Save' : 'Add to plan'}
        </button>
      </form>
    </Sheet>
  );
}

function DayChip({
  label,
  checked,
  onPick,
}: {
  label: string;
  checked: boolean;
  onPick: () => void;
}) {
  return (
    <label className={`chip${checked ? ' chip-on' : ''}`}>
      <input
        type="radio"
        name="plan-day"
        className="visually-hidden"
        checked={checked}
        onChange={onPick}
      />
      {label}
    </label>
  );
}
