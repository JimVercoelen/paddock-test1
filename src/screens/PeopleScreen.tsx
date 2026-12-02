import { useState, type FormEvent } from 'react';
import { Avatar } from '../components/Avatar';
import { addPerson, MAX_PEOPLE, MIN_PEOPLE, removePerson, renamePerson } from '../trips/trips';
import type { Person, Trip } from '../trips/types';

type Props = {
  trip: Trip;
  onChange: (trip: Trip) => void;
};

/** Who is on the trip: add, rename and remove, 3 to 8 people. */
export function PeopleScreen({ trip, onChange }: Props) {
  const [name, setName] = useState('');
  const [addError, setAddError] = useState<string | null>(null);
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [blocked, setBlocked] = useState<{ personId: string; message: string } | null>(null);

  const count = trip.people.length;
  const full = count >= MAX_PEOPLE;
  const empty = count === 0;

  function add(event: FormEvent) {
    event.preventDefault();
    const result = addPerson(trip, name);
    if (!result.ok) {
      setAddError(result.error);
      return;
    }
    onChange(result.trip);
    setName('');
    setAddError(null);
  }

  function remove(person: Person) {
    const result = removePerson(trip, person.id);
    if (!result.ok) {
      setBlocked({ personId: person.id, message: result.error });
      return;
    }
    setBlocked(null);
    onChange(result.trip);
  }

  const hint = full
    ? `${count} of ${MAX_PEOPLE} people: a trip can have ${MAX_PEOPLE} at most`
    : count < MIN_PEOPLE
      ? `${count} of ${MAX_PEOPLE} people · add at least ${MIN_PEOPLE} to split costs`
      : `${count} of ${MAX_PEOPLE} people`;

  return (
    <>
      {empty && (
        <section className="empty-state compact" aria-labelledby="people-empty-title">
          <div className="empty-icon" aria-hidden="true">
            0
          </div>
          <h2 id="people-empty-title">Who’s coming?</h2>
          <p className="muted">
            Add {MIN_PEOPLE} to {MAX_PEOPLE} people. You can add someone later too: they only share
            the costs they join.
          </p>
        </section>
      )}

      <form onSubmit={add} noValidate>
        {empty && (
          <label className="label" htmlFor="new-person-name">
            Name
          </label>
        )}
        <div className="inline">
          <input
            id="new-person-name"
            className={`input${addError ? ' input-error' : ''}`}
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              setAddError(null);
            }}
            placeholder={empty ? 'e.g. Sanne' : 'Add a person'}
            aria-label={empty ? undefined : 'Add a person'}
            aria-invalid={addError ? true : undefined}
            aria-describedby={addError ? 'new-person-error people-count' : 'people-count'}
            disabled={full}
            autoComplete="off"
          />
          <button type="submit" className="button-primary" disabled={full}>
            Add
          </button>
        </div>
        {addError && (
          <p id="new-person-error" className="error-text" role="alert">
            {addError}
          </p>
        )}
        <p id="people-count" className={`hint${full ? ' hint-warning' : ''}`} aria-live="polite">
          {hint}
        </p>
      </form>

      {!empty && (
        <ul className="card list" aria-label="People on this trip">
          {trip.people.map((person) => (
            <li key={person.id}>
              {renamingId === person.id ? (
                <RenameRow
                  person={person}
                  onCancel={() => setRenamingId(null)}
                  onSave={(newName) => {
                    const result = renamePerson(trip, person.id, newName);
                    if (!result.ok) return result.error;
                    onChange(result.trip);
                    setRenamingId(null);
                    return null;
                  }}
                />
              ) : (
                <div className="row">
                  <Avatar person={person} />
                  <span className="grow row-title">{person.name}</span>
                  <button
                    type="button"
                    className="link"
                    aria-label={`Rename ${person.name}`}
                    onClick={() => {
                      setBlocked(null);
                      setRenamingId(person.id);
                    }}
                  >
                    Rename
                  </button>
                  <button
                    type="button"
                    className="link danger-text"
                    aria-label={`Remove ${person.name}`}
                    onClick={() => remove(person)}
                  >
                    Remove
                  </button>
                </div>
              )}
              {blocked?.personId === person.id && (
                <div className="row-alert">
                  <p className="alert" role="alert">
                    <AlertText
                      message={blocked.message}
                      lead={`${person.name} can’t be removed yet.`}
                    />
                  </p>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

/** The lead sentence in bold, as in the design ("Tom can’t be removed yet."). */
function AlertText({ message, lead }: { message: string; lead: string }) {
  if (!message.startsWith(lead)) return <>{message}</>;
  return (
    <>
      <b>{lead}</b>
      {message.slice(lead.length)}
    </>
  );
}

function RenameRow({
  person,
  onCancel,
  onSave,
}: {
  person: Person;
  onCancel: () => void;
  /** Returns the error to show, or null when saved. */
  onSave: (name: string) => string | null;
}) {
  const [name, setName] = useState(person.name);
  const [error, setError] = useState<string | null>(null);
  const inputId = `rename-${person.id}`;

  function submit(event: FormEvent) {
    event.preventDefault();
    setError(onSave(name));
  }

  return (
    <form className="row rename-row" onSubmit={submit} noValidate>
      <Avatar person={person} />
      <div className="grow">
        <input
          id={inputId}
          className={`input input-small${error ? ' input-error' : ''}`}
          value={name}
          onChange={(e) => {
            setName(e.target.value);
            setError(null);
          }}
          onKeyDown={(e) => {
            if (e.key === 'Escape') onCancel();
          }}
          aria-label={`New name for ${person.name}`}
          aria-invalid={error ? true : undefined}
          autoFocus
          autoComplete="off"
        />
        {error && (
          <p className="error-text" role="alert">
            {error}
          </p>
        )}
      </div>
      <button type="submit" className="link">
        Save
      </button>
      <button type="button" className="link muted" onClick={onCancel}>
        Cancel
      </button>
    </form>
  );
}
