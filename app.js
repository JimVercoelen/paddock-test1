/*
 * Ride log page code: reads the form, calls RideLog (rides.js), renders the
 * total and the ride list, shows field errors and the save-failed banner,
 * and deletes a ride after the browser's confirm().
 * All logic lives in rides.js; this file only talks to the DOM and localStorage.
 *
 * Classic script (loaded after rides.js), so the page works when opened from a file.
 */
(function () {
  'use strict';

  var RideLog = window.RideLog;

  var COPY = {
    errors: {
      date: 'Pick the date of the ride.',
      km: 'Enter a distance above 0 km.',
      note: function (err) {
        return 'Keep the note to ' + err.max + ' characters (now ' + err.length + ').';
      }
    },
    bannerTitle: "Couldn't save the ride in this browser",
    bannerBody: 'Your browser blocked or ran out of storage, so the ride wasn\'t added. ' +
      'Check that this site may store data (private windows often block it) and try again.',
    noRides: 'No rides yet',
    deleteButton: 'Delete',
    deleteLabel: function (date, km) {
      return 'Delete ride of ' + date + ', ' + km + ' km';
    },
    deleteConfirm: function (date, km) {
      return 'Delete the ride of ' + date + ' (' + km + ' km)? This can\'t be undone.';
    }
  };

  var DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  var MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

  // Field order decides which failing field gets focus first.
  var FIELDS = ['date', 'km', 'note'];

  // Reading window.localStorage itself can throw (storage blocked). Then every
  // read finds nothing and every save fails, so the banner explains it.
  function getStorage() {
    try {
      var s = window.localStorage;
      if (s) return s;
    } catch (e) {
      // fall through
    }
    return {
      getItem: function () { return null; },
      setItem: function () { throw new Error('localStorage is not available'); }
    };
  }

  // '2026-11-29' -> 'Sun 29 Nov 2026', read as a local calendar date.
  function formatDate(iso) {
    var parts = iso.split('-');
    var d = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
    return DAYS[d.getDay()] + ' ' + d.getDate() + ' ' + MONTHS[d.getMonth()] + ' ' + d.getFullYear();
  }

  function plural(n, one, many) {
    return n + ' ' + (n === 1 ? one : many);
  }

  // Same length rule as parseRideInput (trimmed), so the counter and the error agree.
  function noteLength(value) {
    return String(value || '').trim().length;
  }

  var storage = getStorage();
  var rides = RideLog.loadRides(storage);

  var el = {
    form: document.getElementById('ride-form'),
    banner: document.getElementById('save-banner'),
    totalKm: document.getElementById('total-km'),
    totalSub: document.getElementById('total-sub'),
    count: document.getElementById('ride-count'),
    list: document.getElementById('ride-list'),
    empty: document.getElementById('empty-state'),
    counter: document.getElementById('ride-note-count'),
    inputs: {
      date: document.getElementById('ride-date'),
      km: document.getElementById('ride-km'),
      note: document.getElementById('ride-note')
    },
    errors: {
      date: document.getElementById('ride-date-err'),
      km: document.getElementById('ride-km-err'),
      note: document.getElementById('ride-note-err')
    }
  };

  function renderTotal() {
    el.totalKm.textContent = RideLog.formatKm(RideLog.totalKm(rides));
    el.totalSub.textContent = rides.length ? 'across ' + plural(rides.length, 'ride', 'rides') : COPY.noRides;
  }

  function renderRow(ride) {
    var li = document.createElement('li');
    li.className = 'ride';

    var date = document.createElement('div');
    date.className = 'date';
    date.textContent = formatDate(ride.date);

    var body = document.createElement('div');
    body.className = 'body';
    var km = document.createElement('div');
    km.className = 'km';
    km.textContent = RideLog.formatKm(ride.km) + ' km';
    body.appendChild(km);
    if (ride.note) {
      var note = document.createElement('div');
      note.className = 'note';
      note.textContent = ride.note;
      body.appendChild(note);
    }

    var del = document.createElement('button');
    del.type = 'button';
    del.className = 'del';
    del.textContent = COPY.deleteButton;
    del.setAttribute('aria-label', COPY.deleteLabel(formatDate(ride.date), RideLog.formatKm(ride.km)));
    del.dataset.id = ride.id;

    li.appendChild(date);
    li.appendChild(body);
    li.appendChild(del);
    return li;
  }

  function renderList() {
    var sorted = RideLog.sortRides(rides);
    var frag = document.createDocumentFragment();
    for (var i = 0; i < sorted.length; i++) frag.appendChild(renderRow(sorted[i]));
    el.list.replaceChildren(frag);

    var has = sorted.length > 0;
    el.list.hidden = !has;
    el.empty.hidden = has;
    el.count.hidden = !has;
    el.count.textContent = has ? plural(sorted.length, 'ride', 'rides') : '';
  }

  function render() {
    renderTotal();
    renderList();
  }

  function renderCounter() {
    el.counter.textContent = noteLength(el.inputs.note.value) + ' / ' + RideLog.NOTE_MAX;
  }

  function setFieldError(field, message) {
    var input = el.inputs[field];
    var line = el.errors[field];
    if (message) {
      line.textContent = message;
      line.hidden = false;
      input.setAttribute('aria-invalid', 'true');
    } else {
      line.textContent = '';
      line.hidden = true;
      input.removeAttribute('aria-invalid');
    }
  }

  function showErrors(errors) {
    var first = null;
    for (var i = 0; i < FIELDS.length; i++) {
      var field = FIELDS[i];
      var err = errors[field];
      var message = null;
      if (err) {
        message = typeof COPY.errors[field] === 'function' ? COPY.errors[field](err) : COPY.errors[field];
        if (!first) first = field;
      }
      setFieldError(field, message);
    }
    if (first) el.inputs[first].focus();
  }

  function showBanner() {
    var title = document.createElement('b');
    title.textContent = COPY.bannerTitle;
    el.banner.replaceChildren(title, document.createTextNode(COPY.bannerBody));
    el.banner.hidden = false;
  }

  function hideBanner() {
    el.banner.hidden = true;
    el.banner.replaceChildren();
  }

  function onSubmit(event) {
    event.preventDefault();

    var result = RideLog.parseRideInput({
      date: el.inputs.date.value,
      km: el.inputs.km.value,
      note: el.inputs.note.value
    });

    if (!result.ok) {
      showErrors(result.errors);
      return;
    }
    showErrors({});

    // Start from what is stored now, so a ride added in another tab isn't overwritten.
    var next = RideLog.loadRides(storage).concat(result.ride);
    var saved = RideLog.saveRides(storage, next);
    if (!saved.ok) {
      // Ride not added; the typed values stay so the person can try again.
      showBanner();
      return;
    }

    rides = next;
    hideBanner();
    render();

    el.inputs.km.value = '';
    el.inputs.note.value = '';
    renderCounter();
    el.inputs.km.focus();
  }

  function findRide(id) {
    for (var i = 0; i < rides.length; i++) {
      if (rides[i].id === id) return rides[i];
    }
    return null;
  }

  // After a delete, focus goes to the ride that took its place (or the one
  // above it); with no rides left, to Distance so the next ride can be added.
  function focusAfterDelete(index) {
    var buttons = el.list.querySelectorAll('button.del');
    var target = buttons[Math.min(index, buttons.length - 1)];
    if (target) target.focus();
    else el.inputs.km.focus();
  }

  function onListClick(event) {
    var button = event.target.closest('button.del');
    if (!button || !el.list.contains(button)) return;

    var ride = findRide(button.dataset.id);
    if (!ride) return;

    var message = COPY.deleteConfirm(formatDate(ride.date), RideLog.formatKm(ride.km));
    if (!window.confirm(message)) return;

    var buttons = Array.prototype.slice.call(el.list.querySelectorAll('button.del'));
    var index = buttons.indexOf(button);

    // Start from what is stored now, so a ride added in another tab isn't overwritten.
    var next = RideLog.removeRide(RideLog.loadRides(storage), ride.id);
    var saved = RideLog.saveRides(storage, next);
    if (!saved.ok) {
      // Storage refused the change: the ride is still stored, so it stays listed.
      return;
    }

    rides = next;
    render();
    focusAfterDelete(index);
  }

  // Another tab changed the rides: show the same list here.
  function onStorage(event) {
    if (event.key !== null && event.key !== RideLog.STORAGE_KEY) return;
    rides = RideLog.loadRides(storage);
    render();
  }

  el.inputs.date.value = RideLog.todayISO();
  el.inputs.note.addEventListener('input', renderCounter);
  el.form.addEventListener('submit', onSubmit);
  el.list.addEventListener('click', onListClick);
  window.addEventListener('storage', onStorage);

  renderCounter();
  render();
})();
