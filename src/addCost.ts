// The Add a cost screen (design TRP-2): what it was, a big euro field, "Who
// paid" name chips and a "Who joined" tick list with each share shown as you
// type. Opening an existing cost shows the same screen with "Remove this cost",
// which removes it straight away. Refusals show in red once Save is tapped.
import { renderFrame } from './frame';
import { checkCostDraft, centsToInput, costFromDraft, inFriendOrder, parseEuro, type CostDraft, type CostErrors } from './costs';
import { el, initial } from './dom';
import { formatEuro } from './money';
import { splitCost } from './split';
import type { Cost, Trip } from './trip';

export interface AddCostOptions {
  trip: Trip;
  /** The cost to change, or undefined to add a new one. */
  cost?: Cost;
  /** Called with the cost to keep once it passes every rule. */
  onSave: (cost: Cost) => void;
  /** Called with the cost's id when "Remove this cost" is tapped. */
  onRemove: (costId: string) => void;
  onBack: () => void;
}

export function renderAddCost(options: AddCostOptions): HTMLElement {
  const { trip, cost, onSave, onRemove, onBack } = options;
  const friendIds = new Set(trip.friends.map((f) => f.id));
  const draft: CostDraft = cost
    ? {
        what: cost.what,
        amount: centsToInput(cost.amountCents),
        paidBy: friendIds.has(cost.paidBy) ? cost.paidBy : null,
        joinedBy: cost.joinedBy.filter((id) => friendIds.has(id)),
      }
    : {
        what: '',
        amount: '',
        paidBy: trip.friends[0]?.id ?? null,
        joinedBy: trip.friends.map((f) => f.id),
      };
  let triedToSave = false;

  const root = el('div', 'add-cost');

  // What it was
  const whatField = el('label', 'field');
  whatField.append(el('span', 'field-label', 'What was it?'));
  const whatInput = el('input', 'field-input');
  whatInput.type = 'text';
  whatInput.name = 'cost-what';
  whatInput.autocomplete = 'off';
  whatInput.placeholder = 'Groceries';
  whatInput.value = draft.what;
  const whatError = el('p', 'field-error');
  whatError.id = 'cost-what-error';
  whatInput.addEventListener('input', () => {
    draft.what = whatInput.value;
    showErrors();
  });
  whatField.append(whatInput, whatError);

  // Amount in euro
  const amountField = el('label', 'field');
  amountField.append(el('span', 'field-label', 'Amount'));
  const amountWrap = el('div', 'euro-field');
  amountWrap.append(el('span', 'euro-sign', '€'));
  const amountInput = el('input', 'euro-input money');
  amountInput.type = 'text';
  amountInput.inputMode = 'decimal';
  amountInput.name = 'cost-amount';
  amountInput.autocomplete = 'off';
  amountInput.placeholder = '0.00';
  amountInput.value = draft.amount;
  amountWrap.append(amountInput);
  const amountError = el('p', 'field-error');
  amountError.id = 'cost-amount-error';
  amountInput.addEventListener('input', () => {
    draft.amount = amountInput.value;
    renderShares();
    showErrors();
  });
  amountField.append(amountWrap, amountError);

  // Who paid: one name chip per friend, one picked.
  const paidHeading = el('h2', 'section-label', 'Who paid');
  const chips = el('div', 'chips');
  chips.setAttribute('role', 'radiogroup');
  chips.setAttribute('aria-label', 'Who paid');
  const paidError = el('p', 'field-error');
  paidError.id = 'cost-paid-error';
  const chipButtons = trip.friends.map((friend) => {
    const chip = el('button', 'chip', friend.name);
    chip.type = 'button';
    chip.setAttribute('role', 'radio');
    chip.dataset.friendId = friend.id;
    chip.addEventListener('click', () => {
      draft.paidBy = friend.id;
      renderChips();
      showErrors();
    });
    return chip;
  });
  chips.append(...chipButtons);

  function renderChips(): void {
    for (const chip of chipButtons) {
      const picked = chip.dataset.friendId === draft.paidBy;
      chip.classList.toggle('is-picked', picked);
      chip.setAttribute('aria-checked', picked ? 'true' : 'false');
    }
  }

  // Who joined: a tick list with each share, and Tick all / Untick all.
  const joinedHead = el('div', 'section-head');
  const joinedHeading = el('h2', 'section-label', 'Who joined');
  const tickAll = el('button', 'link-button tick-all');
  tickAll.type = 'button';
  tickAll.addEventListener('click', () => {
    draft.joinedBy = draft.joinedBy.length === trip.friends.length ? [] : trip.friends.map((f) => f.id);
    renderTicks();
    showErrors();
  });
  joinedHead.append(joinedHeading, tickAll);
  const tickList = el('ul', 'list-card tick-list');
  const joinedError = el('p', 'field-error');
  joinedError.id = 'cost-joined-error';

  const tickRows = trip.friends.map((friend) => {
    const row = el('li', 'list-row tick-row');
    const label = el('label', 'tick-label');
    const box = el('input', 'tick-box');
    box.type = 'checkbox';
    box.name = 'joined';
    box.value = friend.id;
    box.addEventListener('change', () => {
      draft.joinedBy = box.checked
        ? inFriendOrder(trip, [...draft.joinedBy, friend.id])
        : draft.joinedBy.filter((id) => id !== friend.id);
      renderTicks();
      showErrors();
    });
    const avatar = el('span', 'initial', initial(friend.name));
    avatar.setAttribute('aria-hidden', 'true');
    const name = el('span', 'list-row-main tick-name', friend.name);
    const share = el('span', 'share money');
    share.dataset.friendId = friend.id;
    label.append(box, avatar, name, share);
    row.append(label);
    return { row, box, share, id: friend.id };
  });
  tickList.append(...tickRows.map((r) => r.row));

  function renderTicks(): void {
    const ticked = new Set(draft.joinedBy);
    for (const r of tickRows) r.box.checked = ticked.has(r.id);
    tickAll.textContent = draft.joinedBy.length === trip.friends.length ? 'Untick all' : 'Tick all';
    renderShares();
  }

  /** Each ticked person's share of what is typed; leftover cents go one each to the first ticked. */
  function renderShares(): void {
    const amount = parseEuro(draft.amount);
    const joined = inFriendOrder(trip, draft.joinedBy);
    const shares = new Map<string, number>();
    if (amount.ok && joined.length > 0) {
      for (const s of splitCost(amount.cents, joined)) shares.set(s.friendId, s.cents);
    }
    for (const r of tickRows) {
      const cents = shares.get(r.id);
      r.share.textContent = cents === undefined ? '' : formatEuro(cents);
    }
  }

  root.append(whatField, amountField, paidHeading, chips, paidError, joinedHead, tickList, joinedError);

  if (cost) {
    const remove = el('button', 'remove-cost', 'Remove this cost');
    remove.type = 'button';
    remove.addEventListener('click', () => onRemove(cost.id));
    root.append(remove);
  }

  function setError(node: HTMLElement, input: HTMLElement | null, message: string | undefined): void {
    node.textContent = message ?? '';
    node.hidden = !message;
    if (input) input.setAttribute('aria-invalid', message ? 'true' : 'false');
  }

  function showErrors(): void {
    const errors: CostErrors = triedToSave ? checkCostDraft(draft, trip) : {};
    setError(whatError, whatInput, errors.what);
    setError(amountError, amountInput, errors.amount);
    setError(paidError, chips, errors.paidBy);
    setError(joinedError, tickList, errors.joinedBy);
  }

  renderChips();
  renderTicks();
  showErrors();

  return renderFrame({
    title: cost ? 'Change a cost' : 'Add a cost',
    back: { onBack },
    content: [root],
    mainButton: {
      label: cost ? 'Save' : 'Add cost',
      onClick: () => {
        triedToSave = true;
        const result = checkCostDraft(draft, trip);
        showErrors();
        if (result.hasErrors) {
          const first = root.querySelector<HTMLElement>('[aria-invalid="true"]');
          if (first instanceof HTMLInputElement) first.focus();
          else first?.querySelector<HTMLElement>('input, button')?.focus();
          return;
        }
        onSave(costFromDraft(draft, trip, cost?.id));
      },
    },
  });
}
