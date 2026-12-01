/*
 * Ride log logic: validation, sorting, total, delete, load and save.
 * No DOM code and no dependencies. Storage is passed in (anything with
 * getItem/setItem), so the page passes window.localStorage and tests pass a fake.
 *
 * Classic script: in Node it sets module.exports, in the browser window.RideLog.
 */
(function (root) {
  'use strict';

  var STORAGE_KEY = 'rideLog.rides.v1';
  var NOTE_MAX = 140;

  var DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/;
  // Digits with an optional decimal part; '.' or ',' as the separator.
  var KM_RE = /^(\d+([.,]\d*)?|[.,]\d+)$/;

  function pad2(n) {
    return (n < 10 ? '0' : '') + n;
  }

  // True when s is a real calendar date written as YYYY-MM-DD.
  function isISODate(s) {
    if (typeof s !== 'string') return false;
    var m = DATE_RE.exec(s);
    if (!m) return false;
    var y = Number(m[1]);
    var mo = Number(m[2]);
    var d = Number(m[3]);
    if (mo < 1 || mo > 12 || d < 1) return false;
    var dt = new Date(Date.UTC(y, mo - 1, d));
    return dt.getUTCFullYear() === y && dt.getUTCMonth() === mo - 1 && dt.getUTCDate() === d;
  }

  // Today's date in local time (not UTC) as YYYY-MM-DD.
  function todayISO(now) {
    var d = now instanceof Date ? now : new Date(now === undefined ? Date.now() : now);
    return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate());
  }

  // Returns { km } or { error: { code } }.
  function parseKm(value) {
    if (typeof value === 'number') {
      if (!isFinite(value)) return { error: { code: 'invalid' } };
      if (value <= 0) return { error: { code: 'not_positive' } };
      return { km: value };
    }
    var s = value === undefined || value === null ? '' : String(value).trim();
    if (s === '') return { error: { code: 'required' } };
    var negative = s.charAt(0) === '-';
    var digits = negative ? s.slice(1).trim() : s;
    if (!KM_RE.test(digits)) return { error: { code: 'invalid' } };
    var n = Number(digits.replace(',', '.'));
    if (!isFinite(n)) return { error: { code: 'invalid' } };
    if (negative || n <= 0) return { error: { code: 'not_positive' } };
    return { km: n };
  }

  function newId(now) {
    return now.toString(36) + '-' + Math.random().toString(36).slice(2, 10);
  }

  /*
   * Validates form input and builds a ride.
   * input: { date, km, note } as typed (km may be '12,5').
   * options: { now: ms timestamp (default Date.now()), id: string (default generated) }.
   * Returns { ok: true, ride } or { ok: false, errors } where errors has any of:
   *   date: { code: 'required' | 'invalid' }
   *   km:   { code: 'required' | 'invalid' | 'not_positive' }
   *   note: { code: 'too_long', length, max }   (length = the trimmed note's length)
   */
  function parseRideInput(input, options) {
    input = input || {};
    options = options || {};
    var errors = {};

    var date = typeof input.date === 'string' ? input.date.trim() : '';
    if (date === '') errors.date = { code: 'required' };
    else if (!isISODate(date)) errors.date = { code: 'invalid' };

    var km = parseKm(input.km);
    if (km.error) errors.km = km.error;

    var note = input.note === undefined || input.note === null ? '' : String(input.note).trim();
    if (note.length > NOTE_MAX) {
      errors.note = { code: 'too_long', length: note.length, max: NOTE_MAX };
    }

    if (errors.date || errors.km || errors.note) return { ok: false, errors: errors };

    var now = typeof options.now === 'number' ? options.now : Date.now();
    return {
      ok: true,
      ride: {
        id: typeof options.id === 'string' && options.id ? options.id : newId(now),
        date: date,
        km: km.km,
        note: note,
        createdAt: now
      }
    };
  }

  // True when r is a stored ride in the v1 shape.
  function isValidRide(r) {
    return !!r && typeof r === 'object' && !Array.isArray(r) &&
      typeof r.id === 'string' && r.id !== '' &&
      isISODate(r.date) &&
      typeof r.km === 'number' && isFinite(r.km) && r.km > 0 &&
      typeof r.note === 'string' && r.note.length <= NOTE_MAX &&
      typeof r.createdAt === 'number' && isFinite(r.createdAt);
  }

  // New array: date newest first, then the most recently added first. Input is not changed.
  function sortRides(rides) {
    return rides.slice().sort(function (a, b) {
      if (a.date !== b.date) return a.date < b.date ? 1 : -1;
      return b.createdAt - a.createdAt;
    });
  }

  function totalKm(rides) {
    var sum = 0;
    for (var i = 0; i < rides.length; i++) sum += rides[i].km;
    return sum;
  }

  // At most 2 decimals, no trailing zeros, '.' as separator: 141.85 -> '141.85', 62 -> '62'.
  // The page adds ' km'. Rounding is for display only.
  function formatKm(n) {
    var rounded = Math.round((n + Number.EPSILON) * 100) / 100;
    if (rounded === 0) rounded = 0; // no '-0'
    return String(rounded);
  }

  // New array without the ride with this id (unchanged copy when the id is unknown).
  function removeRide(rides, id) {
    return rides.filter(function (r) {
      return r.id !== id;
    });
  }

  // Missing key, blocked storage or broken JSON -> []; invalid entries are skipped.
  function loadRides(storage) {
    var raw;
    try {
      raw = storage.getItem(STORAGE_KEY);
    } catch (e) {
      return [];
    }
    if (raw === null || raw === undefined) return [];
    var data;
    try {
      data = JSON.parse(raw);
    } catch (e) {
      return [];
    }
    if (!Array.isArray(data)) return [];
    return data.filter(isValidRide);
  }

  // Returns { ok: true } or { ok: false, error } (quota, storage blocked); never throws.
  function saveRides(storage, rides) {
    try {
      storage.setItem(STORAGE_KEY, JSON.stringify(rides));
      return { ok: true };
    } catch (e) {
      return { ok: false, error: e };
    }
  }

  var RideLog = {
    STORAGE_KEY: STORAGE_KEY,
    NOTE_MAX: NOTE_MAX,
    parseRideInput: parseRideInput,
    isValidRide: isValidRide,
    sortRides: sortRides,
    totalKm: totalKm,
    formatKm: formatKm,
    removeRide: removeRide,
    loadRides: loadRides,
    saveRides: saveRides,
    todayISO: todayISO
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = RideLog;
  } else {
    root.RideLog = RideLog;
  }
})(typeof window !== 'undefined' ? window : this);
