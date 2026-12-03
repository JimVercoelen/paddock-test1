/** Settle up: who pays whom first, then each friend's balance. The sums live in trip/settle.ts. */
import { Card, CardList, FriendBadge } from '../components/parts';
import { formatAmount } from '../format/money';
import type { Trip } from '../trip/model';
import { balances, isEven, settleUp, type Balance } from '../trip/settle';

type Props = { trip: Trip };

/** "Gets back", "Owes" or "Even", with the amount always shown as a positive number. */
export function balanceText(b: Balance, trip: Trip): { label: string; amount: string; kind: 'gets' | 'owes' | 'even' } {
  const amount = formatAmount(Math.abs(b.netCents), trip.currency);
  if (b.netCents > 0) return { label: 'Gets back', amount, kind: 'gets' };
  if (b.netCents < 0) return { label: 'Owes', amount, kind: 'owes' };
  return { label: 'Even', amount, kind: 'even' };
}

export function SettleScreen({ trip }: Props) {
  if (trip.friends.length === 0) {
    return (
      <div class="settle-screen">
        <p class="placeholder">Add friends on the Trip tab before settling up.</p>
      </div>
    );
  }

  const list = balances(trip);
  const payments = settleUp(list);
  const friend = (id: string) => trip.friends.find((f) => f.id === id)!;

  return (
    <div class="settle-screen">
      <CardList label="Who pays whom">
        {isEven(list) ? (
          <li class="card card-empty settle-even">Everyone is even</li>
        ) : (
          payments.map((p) => {
            const from = friend(p.from);
            const to = friend(p.to);
            return (
              <Card key={`${p.from}-${p.to}`}>
                <div class="row pay-row">
                  <FriendBadge name={from.name} colour={from.colour} />
                  <span class="pay-names">
                    <span class="row-name">{from.name}</span>
                    <span class="pay-sub">pays {to.name}</span>
                  </span>
                  <FriendBadge name={to.name} colour={to.colour} />
                  <span class="pay-amount">{formatAmount(p.cents, trip.currency)}</span>
                </div>
              </Card>
            );
          })
        )}
      </CardList>

      <CardList label="Balances">
        {list.map((b) => {
          const f = friend(b.friendId);
          const text = balanceText(b, trip);
          return (
            <Card key={b.friendId}>
              <div class="row balance-row">
                <FriendBadge name={f.name} colour={f.colour} />
                <span class="row-name">{f.name}</span>
                <span class={`balance balance-${text.kind}`}>
                  <span class="balance-label">{text.label}</span>
                  {text.kind !== 'even' && <span class="balance-amount">{text.amount}</span>}
                </span>
              </div>
            </Card>
          );
        })}
      </CardList>
    </div>
  );
}
