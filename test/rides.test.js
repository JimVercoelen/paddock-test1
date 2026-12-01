'use strict';

// Tests for rides.js, run with Node's built-in runner: `npm test`.
// Each describe block names the acceptance criterion it covers.

const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const RideLog = require('../rides.js');
const { MESSAGES, STORAGE_KEY } = RideLog;

/** A storage double with the localStorage methods load/save use. */
function memoryStorage(initial) {
  const data = Object.assign({}, initial);
  return {
    getItem(key) { return Object.prototype.hasOwnProperty.call(data, key) ? data[key] : null; },
    setItem(key, value) { data[key] = String(value); },
    removeItem(key) { delete data[key]; },
    data
  };
}

/** Adds rides in order with fixed ids and clock, returning the final list. */
function addAll(inputs) {
  let rides = [];
  inputs.forEach((input, i) => {
    const result = RideLog.addRide(rides, input, { makeId: () => 'r' + (i + 1), now: () => 1000 + i });
    assert.equal(result.ok, true, 'expected ' + JSON.stringify(input) + ' to be added');
    rides = result.rides;
  });
  return rides;
}

describe('1. runs with no installed dependencies', () => {
  it('package.json has no dependencies and npm test runs node --test', () => {
    const pkg = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'package.json'), 'utf8'));
    assert.equal(pkg.scripts.test, 'node --test');
    assert.equal(pkg.dependencies, undefined);
    // The only dev package is Playwright, for the browser checks (`npm run test:browser`).
    assert.deepEqual(Object.keys(pkg.devDependencies || {}), ['@playwright/test']);
  });

  it('the tests in test/ load only Node built-ins and the repo\'s own files', () => {
    const dir = __dirname;
    fs.readdirSync(dir).filter((name) => name.endsWith('.js')).forEach((name) => {
      const source = fs.readFileSync(path.join(dir, name), 'utf8');
      const loaded = [...source.matchAll(/require\(\s*['"]([^'"]+)['"]\s*\)/g)].map((m) => m[1]);
      loaded.forEach((id) => {
        assert.ok(id.startsWith('node:') || id.startsWith('.'), name + ' loads ' + id);
      });
    });
  });
});

describe('2. validate', () => {
  it('accepts a valid ride and trims the note', () => {
    const result = RideLog.validate({ date: '2026-11-30', km: '42', note: '  coast road  ' });
    assert.deepEqual(result, { ok: true, value: { date: '2026-11-30', km: 42, note: 'coast road' } });
  });

  it('accepts decimals like 12.5, as text or as a number', () => {
    assert.equal(RideLog.validate({ date: '2026-11-30', km: '12.5' }).value.km, 12.5);
    assert.equal(RideLog.validate({ date: '2026-11-30', km: 12.5 }).value.km, 12.5);
    assert.equal(RideLog.validate({ date: '2026-11-30', km: '.5' }).value.km, 0.5);
  });

  it('makes the note optional', () => {
    assert.equal(RideLog.validate({ date: '2026-11-30', km: 10 }).value.note, '');
    assert.equal(RideLog.validate({ date: '2026-11-30', km: 10, note: null }).value.note, '');
    assert.equal(RideLog.validate({ date: '2026-11-30', km: 10, note: '   ' }).value.note, '');
  });

  it('rejects a missing date', () => {
    for (const date of [undefined, null, '', '   ']) {
      const result = RideLog.validate({ date, km: 10 });
      assert.equal(result.ok, false);
      assert.equal(result.errors.date, MESSAGES.dateMissing);
    }
  });

  it('rejects a bad date', () => {
    for (const date of ['30-11-2026', '2026/11/30', '2026-13-01', '2026-02-30', '2025-02-29', '2026-1-5', 'yesterday', 20261130]) {
      const result = RideLog.validate({ date, km: 10 });
      assert.equal(result.ok, false, 'date ' + date);
      assert.equal(result.errors.date, MESSAGES.dateInvalid, 'date ' + date);
    }
  });

  it('accepts a leap day in a leap year', () => {
    assert.equal(RideLog.validate({ date: '2024-02-29', km: 10 }).ok, true);
  });

  it('rejects km of 0 and negative km', () => {
    for (const km of [0, '0', '0.0', -5, '-5', '-0.5']) {
      const result = RideLog.validate({ date: '2026-11-30', km });
      assert.equal(result.ok, false, 'km ' + km);
      assert.equal(result.errors.km, MESSAGES.kmNotPositive, 'km ' + km);
    }
  });

  it('rejects empty km', () => {
    for (const km of [undefined, null, '', '  ']) {
      const result = RideLog.validate({ date: '2026-11-30', km });
      assert.equal(result.ok, false);
      assert.equal(result.errors.km, MESSAGES.kmMissing);
    }
  });

  it('rejects km that is not a number', () => {
    for (const km of ['abc', '12km', '1e3', '0x10', '12,5', '1.2.3', NaN, Infinity, true, {}]) {
      const result = RideLog.validate({ date: '2026-11-30', km });
      assert.equal(result.ok, false, 'km ' + String(km));
      assert.equal(result.errors.km, MESSAGES.kmInvalid, 'km ' + String(km));
    }
  });

  it('reports every bad field at once, and handles no input at all', () => {
    assert.deepEqual(RideLog.validate({}).errors, { date: MESSAGES.dateMissing, km: MESSAGES.kmMissing });
    assert.equal(RideLog.validate(undefined).ok, false);
    assert.equal(RideLog.validate({ date: '2026-11-30', km: 1, note: 5 }).errors.note, MESSAGES.noteInvalid);
  });

  it('every message is a clear sentence', () => {
    for (const message of Object.values(MESSAGES)) {
      assert.match(message, /^[A-Z].{10,}\.$/);
    }
  });
});

describe('addRide', () => {
  it('adds a valid ride without changing the list passed in', () => {
    const before = [];
    const result = RideLog.addRide(before, { date: '2026-11-30', km: '42', note: ' hills ' }, { makeId: () => 'a', now: () => 5 });
    assert.equal(result.ok, true);
    assert.deepEqual(result.ride, { id: 'a', date: '2026-11-30', km: 42, note: 'hills', createdAt: 5 });
    assert.deepEqual(result.rides, [result.ride]);
    assert.deepEqual(before, []);
  });

  it('rejects invalid input and leaves the rides as they were', () => {
    const rides = addAll([{ date: '2026-11-01', km: 10 }]);
    const result = RideLog.addRide(rides, { date: '', km: 0 });
    assert.equal(result.ok, false);
    assert.deepEqual(Object.keys(result.errors).sort(), ['date', 'km']);
    assert.deepEqual(result.rides, rides);
  });

  it('gives every ride its own id, even when the id maker repeats', () => {
    const first = RideLog.addRide([], { date: '2026-11-01', km: 1 }, { makeId: () => 'same' });
    const second = RideLog.addRide(first.rides, { date: '2026-11-01', km: 2 }, { makeId: () => 'same' });
    assert.notEqual(second.ride.id, 'same');
  });

  it('uses a random id and the clock by default', () => {
    const result = RideLog.addRide([], { date: '2026-11-01', km: 1 });
    assert.equal(typeof result.ride.id, 'string');
    assert.ok(result.ride.id.length > 0);
    assert.ok(Math.abs(result.ride.createdAt - Date.now()) < 5000);
  });
});

describe('3. sortRides', () => {
  it('puts the newest date first', () => {
    const rides = addAll([
      { date: '2026-10-05', km: 1 },
      { date: '2026-11-30', km: 2 },
      { date: '2025-12-31', km: 3 }
    ]);
    assert.deepEqual(RideLog.sortRides(rides).map((r) => r.date), ['2026-11-30', '2026-10-05', '2025-12-31']);
  });

  it('puts the later entry first on the same date', () => {
    const rides = addAll([
      { date: '2026-11-30', km: 1 },
      { date: '2026-11-29', km: 2 },
      { date: '2026-11-30', km: 3 }
    ]);
    assert.deepEqual(RideLog.sortRides(rides).map((r) => r.km), [3, 1, 2]);
  });

  it('on the same date and time, puts the one added later first', () => {
    const rides = [
      { id: 'a', date: '2026-11-30', km: 1, note: '', createdAt: 7 },
      { id: 'b', date: '2026-11-30', km: 2, note: '', createdAt: 7 }
    ];
    assert.deepEqual(RideLog.sortRides(rides).map((r) => r.id), ['b', 'a']);
  });

  it('returns a new list and leaves the original order alone', () => {
    const rides = addAll([{ date: '2026-01-01', km: 1 }, { date: '2026-02-01', km: 2 }]);
    const sorted = RideLog.sortRides(rides);
    assert.notEqual(sorted, rides);
    assert.deepEqual(rides.map((r) => r.date), ['2026-01-01', '2026-02-01']);
  });

  it('gives an empty list for none', () => {
    assert.deepEqual(RideLog.sortRides([]), []);
    assert.deepEqual(RideLog.sortRides(undefined), []);
  });

  it('leaves out entries that are not rides instead of crashing', () => {
    const rides = addAll([{ date: '2026-11-01', km: 1 }, { date: '2026-11-02', km: 2 }]);
    assert.deepEqual(RideLog.sortRides([null, rides[0], 'x', rides[1]]).map((r) => r.id), ['r2', 'r1']);
  });
});

describe('4. totalKm', () => {
  it('is 0 with no rides', () => {
    assert.equal(RideLog.totalKm([]), 0);
    assert.equal(RideLog.totalKm(undefined), 0);
  });

  it('is the sum of all rides, decimals included', () => {
    const rides = addAll([{ date: '2026-11-01', km: 42 }, { date: '2026-11-02', km: '12.5' }, { date: '2026-11-03', km: 0.1 }]);
    assert.equal(RideLog.totalKm(rides), 54.6);
  });

  it('has no float noise', () => {
    const rides = addAll([{ date: '2026-11-01', km: 0.1 }, { date: '2026-11-02', km: 0.2 }]);
    assert.equal(RideLog.totalKm(rides), 0.3);
  });

  it('drops after a delete', () => {
    const rides = addAll([{ date: '2026-11-01', km: 30 }, { date: '2026-11-02', km: 20 }]);
    assert.equal(RideLog.totalKm(rides), 50);
    assert.equal(RideLog.totalKm(RideLog.deleteRide(rides, 'r1')), 20);
  });
});

describe('5. deleteRide', () => {
  it('removes only the ride with that id', () => {
    const rides = addAll([{ date: '2026-11-01', km: 1 }, { date: '2026-11-02', km: 2 }, { date: '2026-11-03', km: 3 }]);
    assert.deepEqual(RideLog.deleteRide(rides, 'r2').map((r) => r.id), ['r1', 'r3']);
    assert.equal(rides.length, 3, 'the list passed in is unchanged');
  });

  it('changes nothing for an unknown id', () => {
    const rides = addAll([{ date: '2026-11-01', km: 1 }, { date: '2026-11-02', km: 2 }]);
    assert.deepEqual(RideLog.deleteRide(rides, 'nope'), rides);
    assert.deepEqual(RideLog.deleteRide(rides, undefined), rides);
    assert.deepEqual(RideLog.deleteRide([], 'r1'), []);
  });
});

describe('6. load and save', () => {
  const valid = { id: 'a', date: '2026-11-30', km: 12.5, note: 'coast', createdAt: 100 };

  it('loads empty or missing storage as no rides', () => {
    assert.deepEqual(RideLog.load(memoryStorage()), []);
    assert.deepEqual(RideLog.load(memoryStorage({ [STORAGE_KEY]: '' })), []);
    assert.deepEqual(RideLog.load(undefined), []);
    assert.deepEqual(RideLog.load(null), []);
    assert.deepEqual(RideLog.load({}), []);
  });

  it('loads broken storage as no rides, never a crash', () => {
    for (const raw of ['{not json', 'null', '42', '"text"', '{"id":"a"}']) {
      assert.deepEqual(RideLog.load(memoryStorage({ [STORAGE_KEY]: raw })), [], 'raw ' + raw);
    }
  });

  it('loads as no rides when reading storage throws', () => {
    const blocked = { getItem() { throw new Error('SecurityError'); } };
    assert.deepEqual(RideLog.load(blocked), []);
  });

  it('keeps the valid rides from partly broken storage', () => {
    const entries = [
      valid,
      null,
      'ride',
      { ...valid, id: '' },
      { ...valid, id: 'b', date: '2026-02-30' },
      { ...valid, id: 'c', km: 0 },
      { ...valid, id: 'd', km: '5' },
      { ...valid, id: 'e', note: 7 },
      { ...valid, id: 'f', createdAt: 'later' },
      { ...valid, km: 99 },
      { id: 'g', date: '2026-11-01', km: 3, createdAt: 200 }
    ];
    const rides = RideLog.load(memoryStorage({ [STORAGE_KEY]: JSON.stringify(entries) }));
    assert.deepEqual(rides, [valid, { id: 'g', date: '2026-11-01', km: 3, note: '', createdAt: 200 }]);
  });

  it('save then load returns the same rides', () => {
    const storage = memoryStorage();
    const rides = addAll([{ date: '2026-11-01', km: 42, note: 'hills' }, { date: '2026-11-02', km: '12.5' }]);
    assert.equal(RideLog.save(storage, rides), true);
    assert.deepEqual(RideLog.load(storage), rides);
  });

  it('saves under ride-log.rides as a JSON list of { id, date, km, note, createdAt }', () => {
    const storage = memoryStorage();
    RideLog.save(storage, [{ ...valid, extra: 'dropped' }]);
    assert.equal(STORAGE_KEY, 'ride-log.rides');
    assert.deepEqual(JSON.parse(storage.data['ride-log.rides']), [valid]);
  });

  it('returns false when storage is missing or refuses', () => {
    assert.equal(RideLog.save(undefined, []), false);
    assert.equal(RideLog.save({}, []), false);
    const full = { setItem() { throw new Error('QuotaExceededError'); } };
    assert.equal(RideLog.save(full, [valid]), false);
  });

  it('skips entries that are not rides instead of throwing', () => {
    const storage = memoryStorage();
    assert.equal(RideLog.save(storage, [null, valid, 'x']), true);
    assert.deepEqual(RideLog.load(storage), [valid]);
  });
});

describe('7. loads in a browser and in Node', () => {
  it('loads in Node via require', () => {
    for (const name of ['validate', 'addRide', 'deleteRide', 'sortRides', 'totalKm', 'load', 'save']) {
      assert.equal(typeof RideLog[name], 'function', name);
    }
  });

  it('loads as a plain browser script and sets window.RideLog', () => {
    const source = fs.readFileSync(path.join(__dirname, '..', 'rides.js'), 'utf8');
    const window = {};
    const context = vm.createContext({ window });
    vm.runInContext(source, context, { filename: 'rides.js' });
    assert.equal(typeof window.RideLog, 'object');
    assert.equal(window.RideLog.STORAGE_KEY, 'ride-log.rides');
    assert.equal(window.RideLog.totalKm([{ km: 2 }, { km: 3 }]), 5);
    assert.equal(context.module, undefined, 'no module object leaks into the page');
  });
});
