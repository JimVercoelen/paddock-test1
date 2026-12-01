'use strict';

const { describe, it } = require('node:test');
const assert = require('node:assert/strict');

const RideLog = require('../rides.js');
const {
  STORAGE_KEY,
  NOTE_MAX,
  parseRideInput,
  isValidRide,
  sortRides,
  totalKm,
  formatKm,
  removeRide,
  loadRides,
  saveRides,
  todayISO
} = RideLog;

const NOW = Date.UTC(2026, 11, 1, 9, 30); // fixed timestamp for created rides

function ride(over) {
  return Object.assign(
    { id: 'r1', date: '2026-11-29', km: 62, note: '', createdAt: 1000 },
    over
  );
}

// Minimal Storage stand-in: getItem/setItem over a Map.
function fakeStorage(initial) {
  const map = new Map(Object.entries(initial || {}));
  return {
    getItem(key) {
      return map.has(key) ? map.get(key) : null;
    },
    setItem(key, value) {
      map.set(key, String(value));
    },
    map
  };
}

describe('module shape', () => {
  it('exports the storage key and note limit', () => {
    assert.equal(STORAGE_KEY, 'rideLog.rides.v1');
    assert.equal(NOTE_MAX, 140);
  });
});

describe('parseRideInput', () => {
  const valid = { date: '2026-11-29', km: '62', note: 'Coast road' };

  it('builds a ride from valid input', () => {
    const res = parseRideInput(valid, { now: NOW, id: 'abc' });
    assert.deepEqual(res, {
      ok: true,
      ride: { id: 'abc', date: '2026-11-29', km: 62, note: 'Coast road', createdAt: NOW }
    });
  });

  it('generates an id and timestamp when none are given', () => {
    const before = Date.now();
    const a = parseRideInput(valid);
    const b = parseRideInput(valid);
    assert.equal(a.ok, true);
    assert.equal(typeof a.ride.id, 'string');
    assert.ok(a.ride.id.length > 0);
    assert.notEqual(a.ride.id, b.ride.id);
    assert.ok(a.ride.createdAt >= before && a.ride.createdAt <= Date.now());
    assert.ok(isValidRide(a.ride));
  });

  describe('date', () => {
    it('is required', () => {
      for (const date of [undefined, '', '   ']) {
        const res = parseRideInput({ ...valid, date });
        assert.equal(res.ok, false);
        assert.deepEqual(res.errors.date, { code: 'required' });
      }
    });

    it('must be a real YYYY-MM-DD date', () => {
      for (const date of ['2026-02-30', '2026-13-01', '2026-00-10', '2026-11-00', '29-11-2026', '2026/11/29', '2026-1-5', 'yesterday']) {
        const res = parseRideInput({ ...valid, date });
        assert.equal(res.ok, false, date);
        assert.deepEqual(res.errors.date, { code: 'invalid' }, date);
      }
    });

    it('accepts a leap day only in a leap year', () => {
      assert.equal(parseRideInput({ ...valid, date: '2028-02-29' }).ok, true);
      assert.deepEqual(parseRideInput({ ...valid, date: '2026-02-29' }).errors.date, { code: 'invalid' });
    });

    it('allows future dates', () => {
      assert.equal(parseRideInput({ ...valid, date: '2099-12-31' }).ok, true);
    });
  });

  describe('km', () => {
    it('is required', () => {
      for (const km of [undefined, null, '', '  ']) {
        const res = parseRideInput({ ...valid, km });
        assert.deepEqual(res.errors.km, { code: 'required' }, String(km));
      }
    });

    it('must be above 0', () => {
      for (const km of ['0', '0.0', '-5', '- 5', 0, -3]) {
        const res = parseRideInput({ ...valid, km });
        assert.deepEqual(res.errors.km, { code: 'not_positive' }, String(km));
      }
    });

    it('rejects text and malformed numbers', () => {
      for (const km of ['abc', '12km', '1.2.3', '1e3', '12,5,1', 'Infinity', NaN, Infinity]) {
        const res = parseRideInput({ ...valid, km });
        assert.deepEqual(res.errors.km, { code: 'invalid' }, String(km));
      }
    });

    it('accepts decimals with a point or a comma', () => {
      assert.equal(parseRideInput({ ...valid, km: '12.5' }).ride.km, 12.5);
      assert.equal(parseRideInput({ ...valid, km: '12,5' }).ride.km, 12.5);
      assert.equal(parseRideInput({ ...valid, km: ' 0,25 ' }).ride.km, 0.25);
      assert.equal(parseRideInput({ ...valid, km: 7.75 }).ride.km, 7.75);
    });

    it('stores the value as entered, without rounding', () => {
      assert.equal(parseRideInput({ ...valid, km: '141.856' }).ride.km, 141.856);
    });
  });

  describe('note', () => {
    it('is optional and trimmed', () => {
      assert.equal(parseRideInput({ ...valid, note: undefined }).ride.note, '');
      assert.equal(parseRideInput({ ...valid, note: '  Coast road \n' }).ride.note, 'Coast road');
    });

    it('allows exactly 140 characters', () => {
      const res = parseRideInput({ ...valid, note: 'a'.repeat(140) });
      assert.equal(res.ok, true);
      assert.equal(res.ride.note.length, 140);
    });

    it('counts length after trimming', () => {
      assert.equal(parseRideInput({ ...valid, note: '  ' + 'a'.repeat(140) + '  ' }).ok, true);
    });

    it('rejects more than 140 characters and reports the length', () => {
      const res = parseRideInput({ ...valid, note: 'a'.repeat(147) });
      assert.equal(res.ok, false);
      assert.deepEqual(res.errors.note, { code: 'too_long', length: 147, max: 140 });
    });
  });

  it('reports several errors at once', () => {
    const res = parseRideInput({ date: '2026-02-30', km: '0', note: 'x'.repeat(141) });
    assert.deepEqual(res, {
      ok: false,
      errors: {
        date: { code: 'invalid' },
        km: { code: 'not_positive' },
        note: { code: 'too_long', length: 141, max: 140 }
      }
    });
  });

  it('only reports the fields that fail', () => {
    const res = parseRideInput({ date: '', km: '12' });
    assert.deepEqual(res.errors, { date: { code: 'required' } });
  });

  it('handles missing input without throwing', () => {
    const res = parseRideInput();
    assert.equal(res.ok, false);
    assert.deepEqual(res.errors, { date: { code: 'required' }, km: { code: 'required' } });
  });
});

describe('sortRides', () => {
  it('puts the newest date first', () => {
    const rides = [ride({ id: 'a', date: '2026-10-01' }), ride({ id: 'b', date: '2026-11-29' }), ride({ id: 'c', date: '2025-12-31' })];
    assert.deepEqual(sortRides(rides).map((r) => r.id), ['b', 'a', 'c']);
  });

  it('puts the most recently added first on the same date', () => {
    const rides = [ride({ id: 'a', createdAt: 1 }), ride({ id: 'b', createdAt: 3 }), ride({ id: 'c', createdAt: 2 })];
    assert.deepEqual(sortRides(rides).map((r) => r.id), ['b', 'c', 'a']);
  });

  it('does not change the input array', () => {
    const rides = [ride({ id: 'a', date: '2026-01-01' }), ride({ id: 'b', date: '2026-02-01' })];
    const copy = rides.slice();
    const sorted = sortRides(rides);
    assert.notEqual(sorted, rides);
    assert.deepEqual(rides, copy);
  });

  it('returns an empty list for no rides', () => {
    assert.deepEqual(sortRides([]), []);
  });
});

describe('totalKm and formatKm', () => {
  it('totals to 0 for no rides', () => {
    assert.equal(totalKm([]), 0);
    assert.equal(formatKm(totalKm([])), '0');
  });

  it('sums all rides', () => {
    assert.equal(totalKm([ride({ km: 62 }), ride({ km: 79.85 })]), 141.85);
  });

  it('shows 0.1 + 0.2 as 0.3', () => {
    assert.equal(formatKm(totalKm([ride({ km: 0.1 }), ride({ km: 0.2 })])), '0.3');
  });

  it('shows at most 2 decimals, without trailing zeros', () => {
    assert.equal(formatKm(141.85), '141.85');
    assert.equal(formatKm(62), '62');
    assert.equal(formatKm(12.5), '12.5');
    assert.equal(formatKm(12.50), '12.5');
    assert.equal(formatKm(1.005), '1.01');
    assert.equal(formatKm(141.856), '141.86');
    assert.equal(formatKm(0.001), '0');
  });

  it('never shows -0', () => {
    assert.equal(formatKm(-0), '0');
    assert.equal(formatKm(-0.001), '0');
  });
});

describe('removeRide', () => {
  const rides = [ride({ id: 'a' }), ride({ id: 'b' }), ride({ id: 'c' })];

  it('removes only the ride with that id', () => {
    assert.deepEqual(removeRide(rides, 'b').map((r) => r.id), ['a', 'c']);
    assert.equal(rides.length, 3);
  });

  it('leaves the list as it was for an unknown id', () => {
    const res = removeRide(rides, 'zzz');
    assert.deepEqual(res, rides);
    assert.notEqual(res, rides);
  });
});

describe('isValidRide', () => {
  it('accepts a ride in the v1 shape', () => {
    assert.equal(isValidRide(ride()), true);
  });

  it('rejects anything else', () => {
    const bad = [
      null, 'ride', 42, [], {},
      ride({ id: '' }), ride({ id: 7 }),
      ride({ date: '2026-02-30' }), ride({ date: 20261129 }),
      ride({ km: 0 }), ride({ km: -1 }), ride({ km: '62' }), ride({ km: NaN }),
      ride({ note: null }), ride({ note: 'a'.repeat(141) }),
      ride({ createdAt: '1000' }), ride({ createdAt: Infinity })
    ];
    for (const r of bad) assert.equal(isValidRide(r), false, JSON.stringify(r));
  });
});

describe('loadRides and saveRides', () => {
  it('loads [] when the key is missing', () => {
    assert.deepEqual(loadRides(fakeStorage()), []);
  });

  it('loads [] for broken JSON', () => {
    assert.deepEqual(loadRides(fakeStorage({ [STORAGE_KEY]: '{not json' })), []);
  });

  it('loads [] when the stored value is not an array', () => {
    assert.deepEqual(loadRides(fakeStorage({ [STORAGE_KEY]: '{"id":"a"}' })), []);
    assert.deepEqual(loadRides(fakeStorage({ [STORAGE_KEY]: 'null' })), []);
  });

  it('skips invalid entries and keeps the valid ones', () => {
    const stored = [ride({ id: 'a' }), { id: 'b' }, null, ride({ id: 'c', km: -2 }), ride({ id: 'd', date: '2026-11-01' })];
    const res = loadRides(fakeStorage({ [STORAGE_KEY]: JSON.stringify(stored) }));
    assert.deepEqual(res.map((r) => r.id), ['a', 'd']);
  });

  it('loads [] when getItem throws (storage blocked)', () => {
    const storage = { getItem() { throw new Error('SecurityError'); }, setItem() {} };
    assert.deepEqual(loadRides(storage), []);
  });

  it('round trips: save then load gives the same rides', () => {
    const storage = fakeStorage();
    const rides = [ride({ id: 'a', km: 12.5, note: 'Coast road' }), ride({ id: 'b', date: '2026-11-30', createdAt: 2000 })];
    assert.deepEqual(saveRides(storage, rides), { ok: true });
    assert.ok(storage.map.has(STORAGE_KEY));
    assert.deepEqual(loadRides(storage), rides);
  });

  it('reports a setItem failure instead of throwing', () => {
    const quota = new Error('QuotaExceededError');
    const storage = { getItem() { return null; }, setItem() { throw quota; } };
    let res;
    assert.doesNotThrow(() => { res = saveRides(storage, [ride()]); });
    assert.deepEqual(res, { ok: false, error: quota });
  });
});

describe('todayISO', () => {
  it('formats a date as YYYY-MM-DD with zero padding', () => {
    assert.equal(todayISO(new Date(2026, 0, 5, 12)), '2026-01-05');
  });

  it('accepts a timestamp and defaults to now', () => {
    const d = new Date(2026, 10, 29, 15);
    assert.equal(todayISO(d.getTime()), '2026-11-29');
    assert.match(todayISO(), /^\d{4}-\d{2}-\d{2}$/);
  });

  it('uses local time, not UTC, just after midnight', () => {
    const saved = process.env.TZ;
    try {
      // UTC+13 in December: 00:05 local on 1 Dec is still 30 Nov in UTC.
      process.env.TZ = 'Pacific/Auckland';
      const justAfterMidnight = new Date(2026, 11, 1, 0, 5);
      assert.equal(justAfterMidnight.toISOString().slice(0, 10), '2026-11-30');
      assert.equal(todayISO(justAfterMidnight), '2026-12-01');

      // UTC-8: 23:55 local on 30 Nov is already 1 Dec in UTC.
      process.env.TZ = 'America/Los_Angeles';
      const justBeforeMidnight = new Date(2026, 10, 30, 23, 55);
      assert.equal(justBeforeMidnight.toISOString().slice(0, 10), '2026-12-01');
      assert.equal(todayISO(justBeforeMidnight), '2026-11-30');
    } finally {
      if (saved === undefined) delete process.env.TZ;
      else process.env.TZ = saved;
    }
  });
});

describe('rides.js has no DOM code and no dependencies (AC2)', () => {
  const fs = require('node:fs');
  const path = require('node:path');
  const root = path.join(__dirname, '..');
  // Comments stripped so the file header's wording doesn't count.
  const source = fs
    .readFileSync(path.join(root, 'rides.js'), 'utf8')
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/\/\/.*$/gm, '');

  it('uses no DOM APIs', () => {
    for (const word of ['document', 'innerHTML', 'textContent', 'addEventListener', 'querySelector', 'getElementById']) {
      assert.ok(!source.includes(word), `rides.js mentions ${word}`);
    }
  });

  it('requires nothing', () => {
    assert.ok(!/\brequire\s*\(/.test(source), 'rides.js calls require');
    assert.ok(!/\bimport\b/.test(source), 'rides.js imports');
  });

  // Dev dependencies (Playwright, from the page ticket) are fine; runtime ones are not.
  it('package.json has no runtime dependencies', () => {
    const pkg = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));
    assert.equal(pkg.dependencies, undefined);
  });
});
