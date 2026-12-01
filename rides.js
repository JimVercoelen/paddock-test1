// rides.js: the ride log's logic (check input, add, delete, sort, total, load and save rides).
/*
 * Ride log logic: no DOM, so it runs in Node's test runner and in the page.
 *
 * Loads as a plain browser script (sets window.RideLog) and as a Node module
 * (module.exports). Every function is pure except load/save, which read and
 * write through the storage object passed in (localStorage in the page).
 *
 * A ride: { id: string, date: 'YYYY-MM-DD', km: number > 0, note: string, createdAt: number (ms) }
 */
(function (root, factory) {
  var api = factory();
  if (typeof module === 'object' && module && module.exports) {
    module.exports = api;
  } else {
    root.RideLog = api;
  }
})(typeof window !== 'undefined' ? window : this, function () {
  'use strict';

  var STORAGE_KEY = 'ride-log.rides';

  var MESSAGES = {
    dateMissing: 'Enter the date of the ride.',
    dateInvalid: 'Enter a real date as YYYY-MM-DD.',
    kmMissing: 'Enter the distance in km.',
    kmInvalid: 'The distance must be a number, like 42 or 12.5.',
    kmNotPositive: 'The distance must be more than 0 km.',
    noteInvalid: 'The note must be text.'
  };

  var DATE_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;
  // Plain decimal numbers only: "12", "12.5", ".5". No signs, exponents or hex.
  var KM_PATTERN = /^(\d+(\.\d*)?|\.\d+)$/;

  function isRealDate(value) {
    if (typeof value !== 'string') return false;
    var match = DATE_PATTERN.exec(value);
    if (!match) return false;
    var year = Number(match[1]);
    var month = Number(match[2]);
    var day = Number(match[3]);
    var d = new Date(Date.UTC(year, month - 1, day));
    return d.getUTCFullYear() === year && d.getUTCMonth() === month - 1 && d.getUTCDate() === day;
  }

  function checkDate(value) {
    if (value === undefined || value === null) return { error: MESSAGES.dateMissing };
    if (typeof value !== 'string') return { error: MESSAGES.dateInvalid };
    var date = value.trim();
    if (date === '') return { error: MESSAGES.dateMissing };
    if (!isRealDate(date)) return { error: MESSAGES.dateInvalid };
    return { value: date };
  }

  function checkKm(value) {
    var km;
    if (value === undefined || value === null) return { error: MESSAGES.kmMissing };
    if (typeof value === 'number') {
      km = value;
    } else if (typeof value === 'string') {
      var text = value.trim();
      if (text === '') return { error: MESSAGES.kmMissing };
      if (!KM_PATTERN.test(text)) {
        return { error: /^-\s*(\d|\.\d)/.test(text) ? MESSAGES.kmNotPositive : MESSAGES.kmInvalid };
      }
      km = Number(text);
    } else {
      return { error: MESSAGES.kmInvalid };
    }
    if (!Number.isFinite(km)) return { error: MESSAGES.kmInvalid };
    if (km <= 0) return { error: MESSAGES.kmNotPositive };
    return { value: km };
  }

  function checkNote(value) {
    if (value === undefined || value === null) return { value: '' };
    if (typeof value !== 'string') return { error: MESSAGES.noteInvalid };
    return { value: value.trim() };
  }

  /**
   * Checks form input ({ date, km, note }; km may be a string from a form field).
   * Returns { ok: true, value: { date, km, note } } or { ok: false, errors: { field: message } }.
   */
  function validate(input) {
    var source = input && typeof input === 'object' ? input : {};
    var date = checkDate(source.date);
    var km = checkKm(source.km);
    var note = checkNote(source.note);
    var errors = {};
    if (date.error) errors.date = date.error;
    if (km.error) errors.km = km.error;
    if (note.error) errors.note = note.error;
    if (Object.keys(errors).length > 0) return { ok: false, errors: errors };
    return { ok: true, value: { date: date.value, km: km.value, note: note.value } };
  }

  function randomId() {
    var c = typeof globalThis !== 'undefined' ? globalThis.crypto : undefined;
    if (c && typeof c.randomUUID === 'function') return c.randomUUID();
    return Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 10);
  }

  /**
   * Adds a ride. Never changes the list passed in.
   * options: { now: () => ms, makeId: () => string } (for tests; defaults to Date.now and a random id).
   * Returns { ok: true, rides, ride } or { ok: false, errors, rides } (rides unchanged).
   */
  function addRide(rides, input, options) {
    var list = Array.isArray(rides) ? rides : [];
    var opts = options || {};
    var checked = validate(input);
    if (!checked.ok) return { ok: false, errors: checked.errors, rides: list.slice() };

    var makeId = typeof opts.makeId === 'function' ? opts.makeId : randomId;
    var now = typeof opts.now === 'function' ? opts.now : Date.now;
    var taken = {};
    list.forEach(function (r) { if (r) taken[r.id] = true; });
    var id = String(makeId());
    while (taken[id]) id = randomId();

    var ride = {
      id: id,
      date: checked.value.date,
      km: checked.value.km,
      note: checked.value.note,
      createdAt: Number(now())
    };
    return { ok: true, ride: ride, rides: list.concat([ride]) };
  }

  /** Returns a new list without the ride with this id; an unknown id leaves the list as it was. */
  function deleteRide(rides, id) {
    var list = Array.isArray(rides) ? rides : [];
    return list.filter(function (r) { return !r || r.id !== id; });
  }

  /**
   * Returns a new list, newest date first. Same date: the later entry first
   * (higher createdAt; equal createdAt: the one added to the list later).
   * Entries that are not rides (null, text) are left out.
   */
  function sortRides(rides) {
    var list = Array.isArray(rides) ? rides : [];
    return list
      .filter(function (ride) { return ride && typeof ride === 'object'; })
      .map(function (ride, index) { return { ride: ride, index: index }; })
      .sort(function (a, b) {
        if (a.ride.date !== b.ride.date) return a.ride.date < b.ride.date ? 1 : -1;
        if (a.ride.createdAt !== b.ride.createdAt) return b.ride.createdAt - a.ride.createdAt;
        return b.index - a.index;
      })
      .map(function (entry) { return entry.ride; });
  }

  /** The sum of all rides' km (0 with none), rounded to drop float noise like 0.30000000000000004. */
  function totalKm(rides) {
    var list = Array.isArray(rides) ? rides : [];
    var sum = list.reduce(function (acc, r) { return acc + (r && Number.isFinite(r.km) ? r.km : 0); }, 0);
    return Math.round(sum * 1e6) / 1e6;
  }

  function toStoredRide(entry) {
    if (!entry || typeof entry !== 'object') return null;
    if (typeof entry.id !== 'string' || entry.id === '') return null;
    if (!isRealDate(entry.date)) return null;
    if (typeof entry.km !== 'number' || !Number.isFinite(entry.km) || entry.km <= 0) return null;
    if (entry.note !== undefined && entry.note !== null && typeof entry.note !== 'string') return null;
    if (typeof entry.createdAt !== 'number' || !Number.isFinite(entry.createdAt)) return null;
    return {
      id: entry.id,
      date: entry.date,
      km: entry.km,
      note: typeof entry.note === 'string' ? entry.note.trim() : '',
      createdAt: entry.createdAt
    };
  }

  /**
   * Reads the rides from storage (anything with getItem). Empty, missing,
   * unreadable or broken storage gives []; bad entries and repeated ids are
   * skipped and the valid rides kept. Never throws.
   */
  function load(storage) {
    var raw;
    try {
      raw = storage && typeof storage.getItem === 'function' ? storage.getItem(STORAGE_KEY) : null;
    } catch (e) {
      return [];
    }
    if (typeof raw !== 'string' || raw === '') return [];
    var parsed;
    try {
      parsed = JSON.parse(raw);
    } catch (e) {
      return [];
    }
    if (!Array.isArray(parsed)) return [];
    var seen = {};
    var rides = [];
    parsed.forEach(function (entry) {
      var ride = toStoredRide(entry);
      if (!ride || seen[ride.id]) return;
      seen[ride.id] = true;
      rides.push(ride);
    });
    return rides;
  }

  /**
   * Writes the rides to storage (anything with setItem). Returns true when
   * saved, false when storage is missing or refuses (private mode, full disk).
   */
  function save(storage, rides) {
    if (!storage || typeof storage.setItem !== 'function') return false;
    var list = Array.isArray(rides) ? rides : [];
    var data = list
      .filter(function (r) { return r && typeof r === 'object'; })
      .map(function (r) {
        return { id: r.id, date: r.date, km: r.km, note: r.note, createdAt: r.createdAt };
      });
    try {
      storage.setItem(STORAGE_KEY, JSON.stringify(data));
      return true;
    } catch (e) {
      return false;
    }
  }

  return {
    STORAGE_KEY: STORAGE_KEY,
    MESSAGES: MESSAGES,
    validate: validate,
    addRide: addRide,
    deleteRide: deleteRide,
    sortRides: sortRides,
    totalKm: totalKm,
    load: load,
    save: save
  };
});
