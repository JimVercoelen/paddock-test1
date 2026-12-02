import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import { Sheet } from '../components/Sheet';
import { formatMoney } from '../money';
import {
  createTrip,
  formatTripDates,
  peopleCount,
  renameTrip,
  tripInitials,
  tripNameError,
  tripTotalCents,
} from '../trips/trips';
import type { Trip } from '../trips/types';

type Props = {
  trips: Trip[];
  onCreate: (trip: Trip) => void;
  onOpen: (tripId: string) => void;
  onUpdate: (trip: Trip) => void;
  onDelete: (tripId: string) => void;
};

/** The first screen: every trip with its dates, people and total; create, rename and delete. */
export function TripList({ trips, onCreate, onOpen, onUpdate, onDelete }: Props) {
  const [menuFor, setMenuFor] = useState<string | null>(null);
  const [renaming, setRenaming] = useState<Trip | null>(null);
  const [deleting, setDeleting] = useState<Trip | null>(null);
  const closeMenu = useCallback(() => setMenuFor(null), []);
  const empty = trips.length === 0;

  return (
    <main className="page">
      <header className="page-header">
        <h1>Trips</h1>
        <p className="muted sub">
          {empty
            ? 'Plan a trip and split its costs'
            : trips.length === 1
              ? '1 trip'
              : `${trips.length} trips`}
        </p>
      </header>

      {empty && (
        <section className="empty-state" aria-labelledby="trips-empty-title">
          <div className="empty-icon" aria-hidden="true">
            +
          </div>
          <h2 id="trips-empty-title">No trips yet</h2>
          <p className="muted">
            Start a trip, add the group, then keep the plan and the shared costs in one place.
          </p>
        </section>
      )}

      <CreateTripForm stacked={empty} onCreate={onCreate} />

      {!empty && (
        <ul className="card list" aria-label="Your trips">
          {trips.map((trip) => (
            <TripRow
              key={trip.id}
              trip={trip}
              menuOpen={menuFor === trip.id}
              onOpen={() => onOpen(trip.id)}
              onToggleMenu={() => setMenuFor((id) => (id === trip.id ? null : trip.id))}
              onCloseMenu={closeMenu}
              onRename={() => {
                setMenuFor(null);
                setRenaming(trip);
              }}
              onDelete={() => {
                setMenuFor(null);
                setDeleting(trip);
              }}
            />
          ))}
        </ul>
      )}

      <DeviceNote />

      {renaming && (
        <RenameTripSheet
          trip={renaming}
          onClose={() => setRenaming(null)}
          onSave={(trip) => {
            onUpdate(trip);
            setRenaming(null);
          }}
        />
      )}

      {deleting && (
        <DeleteTripSheet
          trip={deleting}
          onClose={() => setDeleting(null)}
          onConfirm={() => {
            onDelete(deleting.id);
            setDeleting(null);
          }}
        />
      )}
    </main>
  );
}

function CreateTripForm({
  stacked,
  onCreate,
}: {
  stacked: boolean;
  onCreate: (trip: Trip) => void;
}) {
  const [name, setName] = useState('');
  const [error, setError] = useState<string | null>(null);

  function submit(event: FormEvent) {
    event.preventDefault();
    const problem = tripNameError(name);
    if (problem) {
      setError(problem);
      return;
    }
    onCreate(createTrip(name));
    setName('');
    setError(null);
  }

  const input = (
    <input
      id="new-trip-name"
      className={`input${error ? ' input-error' : ''}`}
      value={name}
      onChange={(e) => {
        setName(e.target.value);
        setError(null);
      }}
      placeholder={stacked ? 'e.g. Ardennes weekend' : 'New trip name'}
      aria-label={stacked ? undefined : 'New trip name'}
      aria-invalid={error ? true : undefined}
      aria-describedby={error ? 'new-trip-error' : undefined}
      autoComplete="off"
    />
  );

  return (
    <form onSubmit={submit} noValidate>
      {stacked ? (
        <div className="field">
          <label className="label" htmlFor="new-trip-name">
            Trip name
          </label>
          {input}
        </div>
      ) : (
        <div className="inline">
          {input}
          <button type="submit" className="button-primary">
            Create
          </button>
        </div>
      )}
      {error && (
        <p id="new-trip-error" className="error-text" role="alert">
          {error}
        </p>
      )}
      {stacked && (
        <button type="submit" className="button-primary block form-submit">
          Create trip
        </button>
      )}
    </form>
  );
}

type RowProps = {
  trip: Trip;
  menuOpen: boolean;
  onOpen: () => void;
  onToggleMenu: () => void;
  onCloseMenu: () => void;
  onRename: () => void;
  onDelete: () => void;
};

function TripRow({
  trip,
  menuOpen,
  onOpen,
  onToggleMenu,
  onCloseMenu,
  onRename,
  onDelete,
}: RowProps) {
  const total = tripTotalCents(trip);
  const costCount = trip.costs.length;
  const menuRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!menuOpen) return;
    menuRef.current?.querySelector<HTMLElement>('[role="menuitem"]')?.focus();
    function onPointer(event: PointerEvent) {
      const target = event.target as Node;
      if (!menuRef.current?.contains(target) && !buttonRef.current?.contains(target)) onCloseMenu();
    }
    function onKey(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        onCloseMenu();
        buttonRef.current?.focus();
      }
    }
    document.addEventListener('pointerdown', onPointer);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('pointerdown', onPointer);
      document.removeEventListener('keydown', onKey);
    };
  }, [menuOpen, onCloseMenu]);

  return (
    <li className="row trip-row">
      <button type="button" className="row-main" onClick={onOpen}>
        <span className={`trip-icon trip-color-${iconColor(trip.id)}`} aria-hidden="true">
          {tripInitials(trip.name)}
        </span>
        <span className="grow">
          <span className="row-title">{trip.name}</span>
          <span className="meta">
            {formatTripDates(trip)} · {peopleCount(trip.people.length)}
          </span>
        </span>
        <span className="row-end">
          <span className={`amount amount-strong${total === 0 ? ' muted' : ''}`}>
            {formatMoney(total, trip.currency)}
          </span>
          <span className="meta">
            {costCount === 0 ? 'No costs yet' : costCount === 1 ? '1 cost' : `${costCount} costs`}
          </span>
        </span>
      </button>
      <button
        ref={buttonRef}
        type="button"
        className="dots"
        aria-label={`More for ${trip.name}`}
        aria-haspopup="menu"
        aria-expanded={menuOpen}
        onClick={onToggleMenu}
      >
        ···
      </button>
      {menuOpen && (
        <div ref={menuRef} className="menu" role="menu" aria-label={trip.name}>
          <button type="button" role="menuitem" onClick={onRename}>
            Rename
          </button>
          <button type="button" role="menuitem" className="danger-text" onClick={onDelete}>
            Delete trip
          </button>
        </div>
      )}
    </li>
  );
}

/** A steady colour per trip, picked from its id. */
function iconColor(id: string): number {
  let hash = 0;
  for (const char of id) hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
  return hash % 3;
}

function RenameTripSheet({
  trip,
  onClose,
  onSave,
}: {
  trip: Trip;
  onClose: () => void;
  onSave: (trip: Trip) => void;
}) {
  const [name, setName] = useState(trip.name);
  const [error, setError] = useState<string | null>(null);

  function submit(event: FormEvent) {
    event.preventDefault();
    const result = renameTrip(trip, name);
    if (result.ok) onSave(result.trip);
    else setError(result.error);
  }

  return (
    <Sheet title="Rename trip" onClose={onClose}>
      <form onSubmit={submit} noValidate>
        <div className="field">
          <label className="label" htmlFor="rename-trip-name">
            Trip name
          </label>
          <input
            id="rename-trip-name"
            className={`input${error ? ' input-error' : ''}`}
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              setError(null);
            }}
            aria-invalid={error ? true : undefined}
            aria-describedby={error ? 'rename-trip-error' : undefined}
            autoComplete="off"
          />
          {error && (
            <p id="rename-trip-error" className="error-text" role="alert">
              {error}
            </p>
          )}
        </div>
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

function DeleteTripSheet({
  trip,
  onClose,
  onConfirm,
}: {
  trip: Trip;
  onClose: () => void;
  onConfirm: () => void;
}) {
  const lost =
    trip.people.length > 0
      ? `Its ${peopleCount(trip.people.length)}, plan and costs are removed from this phone.`
      : 'Its plan and costs are removed from this phone.';
  return (
    <Sheet title={`Delete “${trip.name}”?`} onClose={onClose}>
      <p className="muted sheet-text">{lost} This can’t be undone.</p>
      <div className="sheet-actions">
        <button type="button" className="button-danger block" onClick={onConfirm}>
          Delete trip
        </button>
        <button type="button" className="button-ghost block" onClick={onClose}>
          Keep it
        </button>
      </div>
    </Sheet>
  );
}

export function DeviceNote() {
  return (
    <p className="device-note">
      <span aria-hidden="true">ⓘ</span>
      <span>
        <b>Saved on this phone only.</b> Trips stay in this browser. Clearing its data or switching
        phones removes them.
      </span>
    </p>
  );
}
