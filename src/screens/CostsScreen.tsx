/** Costs: the list of costs, the cost form to add or fix one, and the remove confirm. */
import { useState } from 'preact/hooks';
import { Button, Card, CardList, ConfirmPanel, Field, FriendBadge, KeptHere, NameChips, Problem } from '../components/parts';
import { formatAmount } from '../format/money';
import {
  COST_MESSAGES,
  checkCost,
  draftFrom,
  emptyDraft,
  parseAmount,
  removeCost,
  saveCost,
  type Cost,
  type CostDraft,
  type Trip,
} from '../trip/model';
import { shareRange } from '../trip/split';

type Props = {
  trip: Trip;
  onChange: (trip: Trip) => void;
};

/** The form is open for a new cost (id null) or for fixing the cost with this id. */
type Open = { id: string | null; draft: CostDraft } | null;

/** "€ 20,00 each", or "€ 3,33 to € 3,34 each" when the cents don't divide evenly. */
export function eachText(amountCents: number, people: number, trip: Trip): string | null {
  const range = shareRange(amountCents, people);
  if (!range) return null;
  const low = formatAmount(range.low, trip.currency);
  return range.low === range.high ? `${low} each` : `${low} to ${formatAmount(range.high, trip.currency)} each`;
}

export function CostsScreen({ trip, onChange }: Props) {
  const [open, setOpen] = useState<Open>(null);

  if (open) {
    return (
      <CostForm
        trip={trip}
        open={open}
        onSave={(next) => {
          onChange(next);
          setOpen(null);
        }}
        onCancel={() => setOpen(null)}
      />
    );
  }

  const name = (id: string) => trip.friends.find((f) => f.id === id);

  return (
    <div class="costs-screen">
      {trip.friends.length === 0 ? (
        <p class="placeholder">Add friends on the Trip tab before adding costs.</p>
      ) : (
        <Button variant="main" onClick={() => setOpen({ id: null, draft: emptyDraft(trip) })}>
          Add cost
        </Button>
      )}

      <CardList label="Costs">
        {trip.costs.map((cost) => (
          <CostCard key={cost.id} trip={trip} cost={cost} payer={name(cost.paidBy)} onOpen={() => setOpen({ id: cost.id, draft: draftFrom(cost) })} />
        ))}
        {trip.costs.length === 0 && <li class="card card-empty">No costs yet</li>}
      </CardList>

      <KeptHere />
    </div>
  );
}

function CostCard({
  trip,
  cost,
  payer,
  onOpen,
}: {
  trip: Trip;
  cost: Cost;
  payer: { name: string; colour: number } | undefined;
  onOpen: () => void;
}) {
  const joined = cost.joined.length;
  return (
    <Card>
      <button type="button" class="row cost-row" aria-label={`Fix ${cost.what}`} onClick={onOpen}>
        {payer && <FriendBadge name={payer.name} colour={payer.colour} />}
        <span class="cost-main">
          <span class="row-name">{cost.what}</span>
          <span class="cost-sub">
            Paid by {payer?.name ?? 'someone no longer on the trip'} · {joined === trip.friends.length ? 'everyone' : `${joined} joined`}
          </span>
        </span>
        <span class="cost-amounts">
          <span class="cost-amount">{formatAmount(cost.amountCents, trip.currency)}</span>
          <span class="cost-each">{eachText(cost.amountCents, joined, trip)}</span>
        </span>
      </button>
    </Card>
  );
}

function CostForm({
  trip,
  open,
  onSave,
  onCancel,
}: {
  trip: Trip;
  open: NonNullable<Open>;
  onSave: (trip: Trip) => void;
  onCancel: () => void;
}) {
  const [draft, setDraft] = useState<CostDraft>(open.draft);
  const [tried, setTried] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const fixing = open.id !== null;

  // Problems show once Save was pressed, and update while the organiser fixes them.
  const problems = tried ? checkCost(trip, draft).problems : {};
  const hasProblems = Object.keys(problems).length > 0;

  const amountCents = parseAmount(draft.amount);
  const joinedOnTrip = trip.friends.filter((f) => draft.joined.includes(f.id)).length;
  const each = amountCents && amountCents > 0 ? eachText(amountCents, joinedOnTrip, trip) : null;

  function onSubmit(e: Event) {
    e.preventDefault();
    const result = saveCost(trip, draft, open.id ?? undefined);
    if (result.ok) onSave(result.trip);
    else setTried(true);
  }

  function toggleJoined(id: string) {
    setDraft({
      ...draft,
      joined: draft.joined.includes(id) ? draft.joined.filter((j) => j !== id) : [...draft.joined, id],
    });
  }

  return (
    <form class="cost-form" onSubmit={onSubmit} noValidate>
      <h2 class="form-title">{fixing ? 'Fix cost' : 'Add cost'}</h2>
      {hasProblems && <Problem>{COST_MESSAGES.summary}</Problem>}

      <Field
        id="cost-what"
        label="What was it for?"
        placeholder="Dinner on Saturday"
        value={draft.what}
        error={problems.what}
        autoFocus={!fixing}
        onInput={(what) => setDraft({ ...draft, what })}
      />
      <Field
        id="cost-amount"
        label="Amount in euro"
        placeholder="0,00"
        inputMode="decimal"
        value={draft.amount}
        error={problems.amount}
        onInput={(amount) => setDraft({ ...draft, amount })}
      />
      <NameChips
        id="cost-paid-by"
        label="Who paid?"
        friends={trip.friends}
        picked={draft.paidBy ? [draft.paidBy] : []}
        error={problems.paidBy}
        onToggle={(id) => setDraft({ ...draft, paidBy: id })}
      />
      <NameChips
        id="cost-joined"
        label="Who joined?"
        friends={trip.friends}
        picked={draft.joined}
        error={problems.joined}
        onToggle={toggleJoined}
        onAll={(all) => setDraft({ ...draft, joined: all ? trip.friends.map((f) => f.id) : [] })}
      />
      {each && <p class="split-line">Split: {each}</p>}

      <div class="form-actions">
        <Button variant="main" type="submit">
          Save
        </Button>
        <Button variant="plain" onClick={onCancel}>
          Cancel
        </Button>
        {fixing && (
          <Button variant="remove" onClick={() => setConfirming(true)}>
            Remove cost
          </Button>
        )}
      </div>

      {confirming && open.id && (
        <ConfirmPanel
          title={`Remove ${open.draft.what}?`}
          confirmLabel="Remove"
          cancelLabel="Keep"
          onConfirm={() => onSave(removeCost(trip, open.id!))}
          onCancel={() => setConfirming(false)}
        >
          <p class="sheet-text">It comes off the list and out of everyone's balance.</p>
        </ConfirmPanel>
      )}
    </form>
  );
}
