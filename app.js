// app.js: the ride log page (form, delete confirm, list and total), wired to RideLog and localStorage.
/*
 * Loads as a plain browser script after rides.js: sets window.RideLogPage and
 * starts the page. Also loads as a Node module (module.exports) so the helpers
 * and start() can be tested without a browser; nothing starts there.
 *
 * Everything the page needs comes in through start(options), so tests can pass
 * a fake document, storage and confirm.
 */
(function (root, factory) {
  var api = factory();
  if (typeof module === 'object' && module && module.exports) {
    module.exports = api;
  } else {
    root.RideLogPage = api;
    if (root.document && root.RideLog) {
      api.start({
        document: root.document,
        RideLog: root.RideLog,
        getStorage: function () { return root.localStorage; },
        confirm: function (message) { return root.confirm(message); },
        onStorageChange: function (listener) {
          if (typeof root.addEventListener === 'function') root.addEventListener('storage', listener);
        }
      });
    }
  }
})(typeof window !== 'undefined' ? window : this, function () {
  'use strict';

  var CONFIRM_DELETE = 'Delete this ride?';
  var STORAGE_OFF = "Rides can't be saved in this browser";
  var PROBE_KEY = 'ride-log.probe';
  var FIELDS = ['date', 'km', 'note'];

  /** The total for the page: at most 1 decimal, in km ("54.6 km", "50 km", "0 km"). */
  function formatTotal(km) {
    var value = typeof km === 'number' && Number.isFinite(km) ? km : 0;
    var rounded = Math.round(value * 10) / 10;
    if (rounded === 0) rounded = 0; // no "-0 km"
    return rounded + ' km';
  }

  /** One ride's distance as stored ("12.5 km"). */
  function formatKm(km) {
    return km + ' km';
  }

  /** Today's date in the visitor's own timezone as YYYY-MM-DD. */
  function todayLocal(date) {
    var d = date || new Date();
    var month = String(d.getMonth() + 1);
    var day = String(d.getDate());
    return d.getFullYear() + '-' + (month.length < 2 ? '0' : '') + month + '-' + (day.length < 2 ? '0' : '') + day;
  }

  /** localStorage, or null when even reaching it throws (blocked cookies, some file:// setups). */
  function getStorageSafely(getStorage) {
    try {
      return typeof getStorage === 'function' ? getStorage() || null : null;
    } catch (e) {
      return null;
    }
  }

  /** True when this storage takes a write (private mode or a full disk refuse). */
  function canWrite(storage) {
    if (!storage || typeof storage.setItem !== 'function') return false;
    try {
      storage.setItem(PROBE_KEY, '1');
      if (typeof storage.removeItem === 'function') storage.removeItem(PROBE_KEY);
      return true;
    } catch (e) {
      return false;
    }
  }

  /**
   * Starts the page.
   * options: { document, RideLog, getStorage: () => localStorage, confirm: (message) => boolean,
   *            today?: () => 'YYYY-MM-DD', onStorageChange?: (listener) => void (the window's 'storage' event) }
   * Returns a small handle for tests: { rides(), canSave() }.
   */
  function start(options) {
    var doc = options.document;
    var RideLog = options.RideLog;
    var confirmFn = options.confirm;
    var today = typeof options.today === 'function' ? options.today : function () { return todayLocal(); };

    var form = doc.getElementById('ride-form');
    var inputs = {
      date: doc.getElementById('ride-date'),
      km: doc.getElementById('ride-km'),
      note: doc.getElementById('ride-note')
    };
    var errorLine = doc.getElementById('form-error');
    var notice = doc.getElementById('storage-notice');
    var totalEl = doc.getElementById('total-km');
    var list = doc.getElementById('ride-list');
    var empty = doc.getElementById('empty-list');

    // Rides already saved still show when storage can be read but no longer written.
    var found = getStorageSafely(options.getStorage);
    var rides = RideLog.load(found);
    var storage = canWrite(found) ? found : null;

    function showStorageOff() {
      storage = null;
      notice.textContent = STORAGE_OFF;
      notice.hidden = false;
    }

    // Another tab may have saved since this one last read: start every change from what is stored,
    // so one tab never overwrites the other's rides.
    function refresh() {
      if (storage) rides = RideLog.load(storage);
    }

    function persist() {
      if (!storage) return;
      if (!RideLog.save(storage, rides)) showStorageOff();
    }

    function clearErrors() {
      errorLine.textContent = '';
      FIELDS.forEach(function (name) { inputs[name].removeAttribute('aria-invalid'); });
    }

    function showErrors(errors) {
      var messages = [];
      var first = null;
      FIELDS.forEach(function (name) {
        if (errors[name]) {
          messages.push(errors[name]);
          inputs[name].setAttribute('aria-invalid', 'true');
          if (!first) first = inputs[name];
        } else {
          inputs[name].removeAttribute('aria-invalid');
        }
      });
      errorLine.textContent = messages.join(' ');
      if (first && typeof first.focus === 'function') first.focus();
    }

    function rideItem(ride) {
      var item = doc.createElement('li');
      item.className = 'ride';
      item.setAttribute('data-id', ride.id);

      var date = doc.createElement('span');
      date.className = 'ride-date';
      date.textContent = ride.date;

      var km = doc.createElement('span');
      km.className = 'ride-km';
      km.textContent = formatKm(ride.km);

      var note = doc.createElement('span');
      note.className = 'ride-note';
      note.textContent = ride.note;

      var button = doc.createElement('button');
      button.type = 'button';
      button.className = 'ride-delete';
      button.setAttribute('data-id', ride.id);
      button.setAttribute('aria-label', 'Delete the ride on ' + ride.date + ', ' + formatKm(ride.km));
      button.textContent = 'Delete';

      item.appendChild(date);
      item.appendChild(km);
      item.appendChild(note);
      item.appendChild(button);
      return item;
    }

    function render() {
      var sorted = RideLog.sortRides(rides);
      while (list.firstChild) list.removeChild(list.firstChild);
      sorted.forEach(function (ride) { list.appendChild(rideItem(ride)); });
      empty.hidden = sorted.length > 0;
      totalEl.textContent = formatTotal(RideLog.totalKm(rides));
    }

    form.addEventListener('submit', function (event) {
      event.preventDefault();
      refresh();
      var result = RideLog.addRide(rides, {
        date: inputs.date.value,
        km: inputs.km.value,
        note: inputs.note.value
      });
      if (!result.ok) {
        showErrors(result.errors);
        return;
      }
      rides = result.rides;
      persist();
      clearErrors();
      inputs.km.value = '';
      inputs.note.value = '';
      render();
      if (typeof inputs.km.focus === 'function') inputs.km.focus();
    });

    list.addEventListener('click', function (event) {
      var target = event.target;
      var button = target && typeof target.closest === 'function' ? target.closest('.ride-delete') : null;
      if (!button) return;
      var id = button.getAttribute('data-id');
      if (!confirmFn(CONFIRM_DELETE)) return;
      refresh();
      rides = RideLog.deleteRide(rides, id);
      persist();
      render();
    });

    // A change saved in another tab shows here right away (key null: that tab cleared all storage).
    if (typeof options.onStorageChange === 'function') {
      options.onStorageChange(function (event) {
        if (!storage || (event && event.key !== RideLog.STORAGE_KEY && event.key !== null)) return;
        refresh();
        render();
      });
    }

    if (!inputs.date.value) inputs.date.value = today();
    if (!storage) showStorageOff();
    render();

    return {
      rides: function () { return rides.slice(); },
      canSave: function () { return storage !== null; }
    };
  }

  return {
    CONFIRM_DELETE: CONFIRM_DELETE,
    STORAGE_OFF: STORAGE_OFF,
    formatTotal: formatTotal,
    formatKm: formatKm,
    todayLocal: todayLocal,
    getStorageSafely: getStorageSafely,
    canWrite: canWrite,
    start: start
  };
});
