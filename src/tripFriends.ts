// The Trip and friends screen (design TRP-2): the same screen starts a trip
// and, later, changes its name and friends. Refusals show in red under the
// fields once Save is tapped; a friend in any cost can't be removed, and says
// so up front.
import { renderFrame } from './frame';
import {
  MAX_FRIENDS,
  MESSAGES,
  MIN_FRIENDS,
  checkDraft,
  costsInvolving,
  tripFromDraft,
  type TripDraft,
} from './friends';
import type { Trip } from './trip';

export interface TripFriendsOptions {
  /** The saved trip to change, or null to start a new one. */
  trip: Trip | null;
  /** Called with the trip to keep once it passes every rule. */
  onSave: (trip: Trip) => void;
  /** Shows "← Trip" when set (changing an existing trip). */
  onBack?: () => void;
}

function el<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  className?: string,
  text?: string,
): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function initial(name: string): string {
  return name.trim().charAt(0).toLocaleUpperCase();
}

function costsLabel(n: number): string {
  return n === 1 ? 'in 1 cost' : `in ${n} costs`;
}

export function renderTripFriends(options: TripFriendsOptions): HTMLElement {
  const { trip, onSave, onBack } = options;
  const draft: TripDraft = trip
    ? { name: trip.name, friends: trip.friends.map((f) => ({ id: f.id, name: f.name })) }
    : { name: '', friends: Array.from({ length: MIN_FRIENDS }, () => ({ name: '' })) };
  let triedToSave = false;

  const root = el('div', 'trip-friends');

  // Trip name
  const nameField = el('label', 'field');
  nameField.append(el('span', 'field-label', 'Trip name'));
  const nameInput = el('input', 'field-input');
  nameInput.type = 'text';
  nameInput.name = 'trip-name';
  nameInput.autocomplete = 'off';
  nameInput.placeholder = 'Weekend away';
  nameInput.value = draft.name;
  const nameError = el('p', 'field-error');
  nameError.id = 'trip-name-error';
  nameInput.addEventListener('input', () => {
    draft.name = nameInput.value;
    showErrors();
  });
  nameField.append(nameInput, nameError);

  // Friends
  const friendsHeading = el('h2', 'section-label', 'Friends');
  const list = el('ul', 'list-card friend-list');
  const friendsError = el('p', 'field-error');
  friendsError.id = 'friends-error';
  const addSlot = el('div', 'add-friend');
  const rowErrors: HTMLElement[] = [];

  root.append(nameField, friendsHeading, list, friendsError, addSlot);

  function renderRows(focusIndex?: number): void {
    rowErrors.length = 0;
    list.replaceChildren(
      ...draft.friends.map((friend, index) => {
        const row = el('li', 'list-row friend-row');
        const avatar = el('span', 'initial', initial(friend.name));
        avatar.setAttribute('aria-hidden', 'true');

        const main = el('div', 'list-row-main');
        const input = el('input', 'friend-input');
        input.type = 'text';
        input.name = `friend-${index + 1}`;
        input.autocomplete = 'off';
        input.placeholder = `Friend ${index + 1}`;
        input.setAttribute('aria-label', `Friend ${index + 1}`);
        input.value = friend.name;
        const error = el('p', 'field-error');
        rowErrors.push(error);
        input.addEventListener('input', () => {
          friend.name = input.value;
          avatar.textContent = initial(friend.name);
          showErrors();
        });
        main.append(input, error);

        const inCosts = friend.id ? costsInvolving(trip, friend.id) : 0;
        let side: HTMLElement;
        if (inCosts > 0) {
          side = el('span', 'cant-remove');
          side.append(el('span', undefined, "Can't remove"), el('span', 'cant-remove-detail', costsLabel(inCosts)));
        } else {
          const remove = el('button', 'remove-friend', 'Remove');
          remove.type = 'button';
          remove.setAttribute('aria-label', `Remove ${friend.name.trim() || `friend ${index + 1}`}`);
          remove.addEventListener('click', () => {
            draft.friends.splice(index, 1);
            renderRows();
          });
          side = remove;
        }

        row.append(avatar, main, side);
        if (index === focusIndex) queueMicrotask(() => input.focus());
        return row;
      }),
    );
    renderAdd();
    showErrors();
  }

  function renderAdd(): void {
    if (draft.friends.length >= MAX_FRIENDS) {
      addSlot.replaceChildren(el('p', 'add-friend-limit', MESSAGES.tooMany));
      return;
    }
    const add = el('button', 'add-friend-button', '+ Add a friend');
    add.type = 'button';
    add.addEventListener('click', () => {
      draft.friends.push({ name: '' });
      renderRows(draft.friends.length - 1);
    });
    addSlot.replaceChildren(add);
  }

  function setError(node: HTMLElement, input: HTMLInputElement | null, message: string | undefined): void {
    node.textContent = message ?? '';
    node.hidden = !message;
    if (input) input.setAttribute('aria-invalid', message ? 'true' : 'false');
  }

  function showErrors(): void {
    const errors = triedToSave ? checkDraft(draft, trip) :{ rows: [] as (string | undefined)[] };
    setError(nameError, nameInput, 'name' in errors ? errors.name : undefined);
    setError(friendsError, null, 'friends' in errors ? errors.friends : undefined);
    const inputs = list.querySelectorAll<HTMLInputElement>('.friend-input');
    rowErrors.forEach((node, i) => setError(node, inputs[i] ?? null, errors.rows[i]));
  }

  renderRows();

  return renderFrame({
    title: trip ? 'Trip and friends' : 'Start a trip',
    back: onBack ? { onBack } : undefined,
    content: [root],
    mainButton: {
      label: trip ? 'Save' : 'Save trip',
      onClick: () => {
        triedToSave = true;
        const result = checkDraft(draft, trip);
        showErrors();
        if (result.hasErrors) {
          root.querySelector<HTMLInputElement>('[aria-invalid="true"]')?.focus();
          return;
        }
        onSave(tripFromDraft(draft, trip));
      },
    },
  });
}
