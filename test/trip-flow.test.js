// A whole trip from start to settle up, through the same functions the screens call.
// Invented people and amounts only.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  validateDraft, applyDraft, loadTrip, saveTrip,
  validateCost, addCost, updateCost, removeCost, tripTotal, costsNewestFirst,
  balances, settleUp, formatAmount,
} from '../js/trip.js';

const memory = () => {
  const m = new Map();
  return {
    getItem: (k) => (m.has(k) ? m.get(k) : null),
    setItem: (k, v) => m.set(k, String(v)),
    removeItem: (k) => m.delete(k),
  };
};

const NAMES = ['Sam', 'Alex', 'Kim', 'Lee'];
const startTrip = (storage) => {
  const draft = { name: 'Lake weekend', people: NAMES.map((n, i) => ({ id: `p${i}`, name: n })) };
  const checked = validateDraft(draft);
  assert.equal(checked.ok, true);
  const trip = applyDraft(null, checked.trip);
  assert.equal(saveTrip(storage, trip), true);
  return trip;
};
// What the cost form does: check the draft, add or update, save straight away.
const submit = (storage, trip, draft, id) => {
  const r = validateCost(draft, trip);
  assert.equal(r.ok, true, JSON.stringify(r.errors));
  const next = id ? updateCost(trip, id, r.cost) : addCost(trip, r.cost, `c${trip.costs.length + 1}`);
  assert.equal(saveTrip(storage, next), true);
  return next;
};
const byName = (rows) => Object.fromEntries(rows.map((r) => [r.name, r]));
const paymentsText = (trip) => {
  const names = new Map(trip.people.map((p) => [p.id, p.name]));
  return settleUp(balances(trip)).map((p) => `${names.get(p.from)} pays ${names.get(p.to)} ${formatAmount(p.cents)}`);
};

// Scenario 1: start, add costs not everyone joined, change one, remove one.
// Worked out by hand below, in cents.
test('a whole trip: balances and payments match the sums worked out by hand', () => {
  const s = memory();
  let trip = startTrip(s);
  assert.equal(trip.costs.length, 0);
  assert.deepEqual(paymentsText(trip), []); // nothing yet: all square

  // Sam paid 90.00 for everyone; Alex paid 30.01 for Alex, Kim, Lee; Kim paid 12,50 for Sam and Kim.
  trip = submit(s, trip, { what: 'Cabin', amount: '90.00', paidBy: 'p0', joined: ['p0', 'p1', 'p2', 'p3'] });
  trip = submit(s, trip, { what: 'Groceries', amount: '30.01', paidBy: 'p1', joined: ['p1', 'p2', 'p3'] });
  trip = submit(s, trip, { what: 'Coffee', amount: '12,50', paidBy: 'p2', joined: ['p0', 'p2'] });
  assert.equal(tripTotal(trip), 9000 + 3001 + 1250);
  assert.deepEqual(costsNewestFirst(trip).map((c) => c.what), ['Coffee', 'Groceries', 'Cabin']);

  // Shares: Cabin 2250 each. Groceries 3001 / 3 = 1000 r1: Alex 1001, Kim 1000, Lee 1000. Coffee 625 each.
  // Sam:  paid 9000, share 2250 + 625             = 2875  -> +6125
  // Alex: paid 3001, share 2250 + 1001            = 3251  -> -250
  // Kim:  paid 1250, share 2250 + 1000 + 625      = 3875  -> -2625
  // Lee:  paid 0,    share 2250 + 1000            = 3250  -> -3250
  let rows = byName(balances(trip));
  assert.deepEqual([rows.Sam.paid, rows.Sam.share, rows.Sam.balance], [9000, 2875, 6125]);
  assert.deepEqual([rows.Alex.paid, rows.Alex.share, rows.Alex.balance], [3001, 3251, -250]);
  assert.deepEqual([rows.Kim.paid, rows.Kim.share, rows.Kim.balance], [1250, 3875, -2625]);
  assert.deepEqual([rows.Lee.paid, rows.Lee.share, rows.Lee.balance], [0, 3250, -3250]);
  assert.equal(balances(trip).reduce((a, r) => a + r.balance, 0), 0);
  // Nobody squares up apart, so 4 people need 3 payments, all to Sam.
  assert.deepEqual(paymentsText(trip), ['Alex pays Sam €2.50', 'Kim pays Sam €26.25', 'Lee pays Sam €32.50']);

  // Change the coffee: now 20.00 and Lee joined too.
  const coffee = trip.costs.find((c) => c.what === 'Coffee');
  trip = submit(s, trip, { what: 'Coffee', amount: '20', paidBy: 'p2', joined: ['p0', 'p2', 'p3'] }, coffee.id);
  assert.equal(tripTotal(trip), 9000 + 3001 + 2000);
  // Coffee 2000 / 3 = 667 r1: Sam 667, Kim 667, Lee 666.
  // Sam:  9000 - (2250 + 667)        = +6083
  // Alex: 3001 - (2250 + 1001)       = -250
  // Kim:  (1250 -> now 2000) 2000 - (2250 + 1000 + 667) = -1917
  // Lee:  0 - (2250 + 1000 + 666)    = -3916
  rows = byName(balances(trip));
  assert.deepEqual(['Sam', 'Alex', 'Kim', 'Lee'].map((n) => rows[n].balance), [6083, -250, -1917, -3916]);
  assert.deepEqual(paymentsText(trip), ['Alex pays Sam €2.50', 'Kim pays Sam €19.17', 'Lee pays Sam €39.16']);

  // Remove the groceries.
  trip = removeCost(trip, trip.costs.find((c) => c.what === 'Groceries').id);
  assert.equal(saveTrip(s, trip), true);
  assert.equal(tripTotal(trip), 11000);
  // Cabin 2250 each; Coffee as above. Sam +6083, Alex -2250, Kim 2000-2917 = -917, Lee -2916.
  rows = byName(balances(trip));
  assert.deepEqual(['Sam', 'Alex', 'Kim', 'Lee'].map((n) => rows[n].balance), [6083, -2250, -917, -2916]);
  assert.deepEqual(paymentsText(trip), ['Alex pays Sam €22.50', 'Kim pays Sam €9.17', 'Lee pays Sam €29.16']);
});

test('a trip that squares up in two pairs needs only two payments', () => {
  const s = memory();
  let trip = startTrip(s);
  trip = submit(s, trip, { what: 'Fuel', amount: '40', paidBy: 'p0', joined: ['p0', 'p1'] });
  trip = submit(s, trip, { what: 'Tickets', amount: '24', paidBy: 'p2', joined: ['p2', 'p3'] });
  assert.deepEqual(paymentsText(trip), ['Alex pays Sam €20.00', 'Lee pays Kim €12.00']);
});

// Scenario 2: close and reopen the page.
test('closing and reopening the page loses nothing', () => {
  const s = memory();
  let trip = startTrip(s);
  trip = submit(s, trip, { what: 'Cabin', amount: '90.00', paidBy: 'p0', joined: ['p0', 'p1', 'p2', 'p3'] });
  trip = submit(s, trip, { what: 'Groceries', amount: '30,01', paidBy: 'p1', joined: ['p1', 'p2', 'p3'] });
  const before = { total: tripTotal(trip), rows: balances(trip), pays: settleUp(balances(trip)) };

  const reopened = loadTrip(s); // the page reads storage on load
  assert.deepEqual(reopened, trip);
  assert.equal(tripTotal(reopened), before.total);
  assert.deepEqual(balances(reopened), before.rows);
  assert.deepEqual(settleUp(balances(reopened)), before.pays);
  assert.deepEqual(costsNewestFirst(reopened).map((c) => c.what), ['Groceries', 'Cabin']);
});

test('reopening after the last cost was removed shows an empty, square trip', () => {
  const s = memory();
  let trip = startTrip(s);
  trip = submit(s, trip, { what: 'Cabin', amount: '90', paidBy: 'p0', joined: ['p0', 'p1', 'p2', 'p3'] });
  trip = removeCost(trip, 'c1');
  assert.equal(saveTrip(s, trip), true);
  const reopened = loadTrip(s);
  assert.equal(reopened.costs.length, 0);
  assert.deepEqual(settleUp(balances(reopened)), []);
});

// Scenario 3: phone width and one-hand use, read from the stylesheet and the page.
// (How each screen compares with its mockup is a look, checked by a person on a phone-sized window.)
const css = readFileSync(new URL('../css/style.css', import.meta.url), 'utf8');
const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const rule = (selector) => {
  const esc = selector.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const m = new RegExp(`(?:^|\\})\\s*${esc}\\s*\\{([^}]*)\\}`, 'm').exec(css);
  return m ? m[1] : '';
};
const px = (body, prop) => {
  const m = new RegExp(`(?:^|[;\\s])${prop}:\\s*(\\d+)px`).exec(body);
  return m ? Number(m[1]) : 0;
};

test('everything you tap is at least 44 high', () => {
  const tappable = ['.icon-button', '.input', '.amount-field', '.button', '.button-text-danger', '.button-add', '.tab', '.list-row', '.chip'];
  for (const sel of tappable) {
    const body = rule(sel);
    assert.ok(body, `${sel} has a rule`);
    const height = Math.max(px(body, 'height'), px(body, 'min-height'));
    assert.ok(height >= 44, `${sel} is ${height} high`);
  }
  assert.ok(px(rule('.icon-button'), 'width') >= 44, 'icon buttons are 44 wide');
});

test('the page is phone width with no sideways scrolling', () => {
  assert.match(html, /<meta name="viewport" content="width=device-width, initial-scale=1/);
  assert.match(css, /--app-width:\s*430px/);
  assert.match(rule('.app'), /max-width:\s*var\(--app-width\)/);
  assert.match(rule('.app'), /width:\s*100%|margin:\s*0 auto/);
  // Long names wrap instead of pushing the screen wider.
  for (const sel of ['.lines', '.chip']) assert.match(rule(sel), /min-width:\s*0|max-width:\s*100%/, sel);
  assert.doesNotMatch(css, /white-space:\s*nowrap/);
});
