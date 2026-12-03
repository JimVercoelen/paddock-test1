/** Trip: name the trip and add, rename and remove its 3 to 8 friends. */
import { useState } from 'preact/hooks';
import {
  MAX_FRIENDS,
  MIN_FRIENDS,
  addFriend,
  canStart,
  removeFriend,
  renameFriend,
  renameTrip,
  type Result,
  type Trip,
} from '../trip/model';
import { Button, Card, CardList, Field, FriendBadge, KeptHere, Problem } from '../components/parts';

type Props = {
  trip: Trip;
  onChange: (trip: Trip) => void;
  onStart: () => void;
};

/** Where a problem shows its own line: under the add field, or under one friend. */
type ProblemAt = { at: string; message: string } | null;

export function TripScreen({ trip, onChange, onStart }: Props) {
  const [newName, setNewName] = useState('');
  const [editing, setEditing] = useState<{ id: string; name: string } | null>(null);
  const [problem, setProblem] = useState<ProblemAt>(null);

  const count = trip.friends.length;

  function apply(result: Result, at: string): boolean {
    if (result.ok) {
      setProblem(null);
      onChange(result.trip);
      return true;
    }
    setProblem({ at, message: result.error });
    return false;
  }

  function onAdd(e: Event) {
    e.preventDefault();
    if (apply(addFriend(trip, newName), 'add')) setNewName('');
  }

  function onRenameSave(e: Event) {
    e.preventDefault();
    if (!editing) return;
    if (apply(renameFriend(trip, editing.id, editing.name), editing.id)) setEditing(null);
  }

  const lineFor = (at: string) => (problem && problem.at === at ? problem.message : null);

  return (
    <div class="trip-screen">
      {problem && <Problem>{problem.message}</Problem>}

      <Field
        id="trip-name"
        label="Trip name"
        placeholder="Weekend in the Ardennes"
        value={trip.name}
        onInput={(name) => onChange(renameTrip(trip, name))}
      />

      <CardList label={`Friends (${count} of ${MAX_FRIENDS})`}>
        {trip.friends.map((friend) => (
          <Card key={friend.id}>
            {editing?.id === friend.id ? (
              <form class="row row-edit" onSubmit={onRenameSave}>
                <FriendBadge name={editing.name || friend.name} colour={friend.colour} />
                <Field
                  id={`rename-${friend.id}`}
                  label={`New name for ${friend.name}`}
                  value={editing.name}
                  autoFocus
                  error={lineFor(friend.id)}
                  onInput={(name) => setEditing({ id: friend.id, name })}
                />
                <div class="row-actions">
                  <Button type="submit">Save</Button>
                  <Button
                    variant="plain"
                    onClick={() => {
                      setEditing(null);
                      setProblem(null);
                    }}
                  >
                    Cancel
                  </Button>
                </div>
              </form>
            ) : (
              <div class="row">
                <FriendBadge name={friend.name} colour={friend.colour} />
                <span class="row-name">{friend.name}</span>
                <div class="row-actions">
                  <Button
                    aria-label={`Rename ${friend.name}`}
                    onClick={() => {
                      setProblem(null);
                      setEditing({ id: friend.id, name: friend.name });
                    }}
                  >
                    Rename
                  </Button>
                  <Button
                    variant="remove"
                    aria-label={`Remove ${friend.name}`}
                    onClick={() => apply(removeFriend(trip, friend.id), friend.id)}
                  >
                    Remove
                  </Button>
                </div>
                {lineFor(friend.id) && <p class="field-problem row-problem">{lineFor(friend.id)}</p>}
              </div>
            )}
          </Card>
        ))}
        {count === 0 && <li class="card card-empty">No friends yet. Add {MIN_FRIENDS} to {MAX_FRIENDS} people.</li>}
      </CardList>

      <form class="add-friend" onSubmit={onAdd}>
        <Field
          id="new-friend"
          label="Add a friend"
          placeholder="Name"
          value={newName}
          error={lineFor('add')}
          onInput={setNewName}
        />
        <Button type="submit" aria-label="Add friend">
          Add
        </Button>
      </form>

      {!trip.started && (
        <div class="start">
          {count < MIN_FRIENDS && (
            <p class="hint">
              Add {MIN_FRIENDS - count} more {MIN_FRIENDS - count === 1 ? 'friend' : 'friends'} to start the trip.
            </p>
          )}
          <Button variant="main" disabled={!canStart(trip)} onClick={onStart}>
            Start trip
          </Button>
        </div>
      )}

      <KeptHere />
    </div>
  );
}
