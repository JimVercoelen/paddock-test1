'use strict';

// Tests for app.js (the page code), run with Node's built-in runner: `npm test`.
// The page runs against a small fake document built from index.html's ids, so no
// browser or dependency is needed. Each describe block names the acceptance
// criterion of RIDE-3 it covers.

const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const RideLog = require('../rides.js');
const Page = require('../app.js');

const ROOT = path.join(__dirname, '..');
const PAGE_IDS = ['ride-form', 'ride-date', 'ride-km', 'ride-note', 'form-error', 'storage-notice', 'total-km', 'ride-list', 'empty-list'];

/** A tiny element double with what app.js uses. */
function fakeElement(tag) {
  return {
    tagName: tag,
    children: [],
    parent: null,
    attrs: {},
    listeners: {},
    value: '',
    hidden: false,
    textContent: '',
    className: '',
    type: '',
    focused: 0,
    get firstChild() { return this.children[0] || null; },
    appendChild(child) { child.parent = this; this.children.push(child); return child; },
    removeChild(child) { this.children.splice(this.children.indexOf(child), 1); child.parent = null; return child; },
    setAttribute(name, value) { this.attrs[name] = String(value); },
    getAttribute(name) { return Object.prototype.hasOwnProperty.call(this.attrs, name) ? this.attrs[name] : null; },
    removeAttribute(name) { delete this.attrs[name]; },
    addEventListener(type, fn) { this.listeners[type] = fn; },
    focus() { this.focused += 1; },
    closest(selector) {
      const cls = selector.replace(/^\./, '');
      for (let node = this; node; node = node.parent) if (node.className === cls) return node;
      return null;
    }
  };
}

function fakeDocument() {
  const byId = {};
  PAGE_IDS.forEach((id) => { byId[id] = fakeElement(id); });
  byId['storage-notice'].hidden = true;
  return {
    byId,
    getElementById: (id) => byId[id] || null,
    createElement: fakeElement
  };
}

/** A storage double with the localStorage methods the page uses; shared across "reloads". */
function memoryStorage(initial) {
  const data = Object.assign({}, initial);
  return {
    getItem(key) { return Object.prototype.hasOwnProperty.call(data, key) ? data[key] : null; },
    setItem(key, value) { data[key] = String(value); },
    removeItem(key) { delete data[key]; },
    data
  };
}

/** Opens the page on a fresh fake document. Returns helpers to drive it like a visitor. */
function openPage(options) {
  const opts = options || {};
  const doc = fakeDocument();
  const storage = Object.prototype.hasOwnProperty.call(opts, 'storage') ? opts.storage : memoryStorage();
  const confirms = [];
  let answer = true;
  const handle = Page.start({
    document: doc,
    RideLog,
    getStorage: opts.getStorage || (() => storage),
    confirm: (message) => { confirms.push(message); return answer; },
    today: () => '2026-12-01',
    onStorageChange: opts.onStorageChange
  });
  const $ = doc.byId;
  return {
    doc,
    $,
    storage,
    handle,
    confirms,
    answer(value) { answer = value; },
    add(fields) {
      if (fields.date !== undefined) $['ride-date'].value = fields.date;
      if (fields.km !== undefined) $['ride-km'].value = fields.km;
      if (fields.note !== undefined) $['ride-note'].value = fields.note;
      let prevented = false;
      $['ride-form'].listeners.submit({ preventDefault() { prevented = true; } });
      assert.equal(prevented, true, 'the form never navigates away');
    },
    rows() {
      return $['ride-list'].children.map((li) => ({
        id: li.getAttribute('data-id'),
        date: li.children[0].textContent,
        km: li.children[1].textContent,
        note: li.children[2].textContent
      }));
    },
    clickDelete(index) {
      const button = $['ride-list'].children[index].children[3];
      $['ride-list'].listeners.click({ target: button });
    },
    total() { return $['total-km'].textContent; },
    stored() {
      const raw = storage && storage.data[RideLog.STORAGE_KEY];
      return raw === undefined ? undefined : JSON.parse(raw);
    }
  };
}

describe('1. adding a valid ride shows it at the top and raises the total', () => {
  it('starts empty with 0 km and today in the date field', () => {
    const page = openPage();
    assert.deepEqual(page.rows(), []);
    assert.equal(page.total(), '0 km');
    assert.equal(page.$['empty-list'].hidden, false);
    assert.equal(page.$['ride-date'].value, '2026-12-01');
  });

  it('adds a ride, puts the newest at the top and raises the total', () => {
    const page = openPage();
    page.add({ date: '2026-11-20', km: '40', note: '  Coast road ' });
    assert.equal(page.total(), '40 km');
    assert.deepEqual(page.rows().map((r) => [r.date, r.km, r.note]), [['2026-11-20', '40 km', 'Coast road']]);
    assert.equal(page.$['empty-list'].hidden, true);

    page.add({ date: '2026-11-25', km: '12.5', note: '' });
    assert.equal(page.total(), '52.5 km');
    assert.equal(page.rows()[0].date, '2026-11-25');

    page.add({ date: '2026-11-25', km: '3', note: 'later same day' });
    assert.equal(page.rows()[0].note, 'later same day', 'same date: the later entry first');
    assert.equal(page.total(), '55.5 km');
  });

  it('clears distance and note after adding, keeps the date, and saves', () => {
    const page = openPage();
    page.add({ date: '2026-11-20', km: '40', note: 'x' });
    assert.equal(page.$['ride-km'].value, '');
    assert.equal(page.$['ride-note'].value, '');
    assert.equal(page.$['ride-date'].value, '2026-11-20');
    assert.equal(page.stored().length, 1);
  });

  it('shows a note as text, never as markup', () => {
    const page = openPage();
    page.add({ date: '2026-11-20', km: '1', note: '<img src=x onerror=alert(1)>' });
    assert.equal(page.rows()[0].note, '<img src=x onerror=alert(1)>');
    assert.equal(page.$['ride-list'].children[0].children[2].innerHTML, undefined, 'set through textContent only');
  });
});

describe('2. wrong input shows an error and saves nothing', () => {
  const cases = [
    ['a missing date', { date: '', km: '10' }, RideLog.MESSAGES.dateMissing],
    ['a missing distance', { date: '2026-11-20', km: '' }, RideLog.MESSAGES.kmMissing],
    ['distance 0', { date: '2026-11-20', km: '0' }, RideLog.MESSAGES.kmNotPositive],
    ['a negative distance', { date: '2026-11-20', km: '-5' }, RideLog.MESSAGES.kmNotPositive],
    ['a distance that is not a number', { date: '2026-11-20', km: 'abc' }, RideLog.MESSAGES.kmInvalid]
  ];
  cases.forEach(([label, fields, message]) => {
    it('rejects ' + label, () => {
      const page = openPage();
      page.add(fields);
      assert.ok(page.$['form-error'].textContent.includes(message), page.$['form-error'].textContent);
      assert.deepEqual(page.rows(), []);
      assert.equal(page.total(), '0 km');
      assert.equal(page.stored(), undefined, 'nothing written to storage');
    });
  });

  it('marks the wrong fields and focuses the first one', () => {
    const page = openPage();
    page.add({ date: '', km: 'abc' });
    assert.equal(page.$['ride-date'].getAttribute('aria-invalid'), 'true');
    assert.equal(page.$['ride-km'].getAttribute('aria-invalid'), 'true');
    assert.equal(page.$['ride-date'].focused, 1);
  });

  it('clears the error once a valid ride is added', () => {
    const page = openPage();
    page.add({ date: '2026-11-20', km: '0' });
    page.add({ km: '5' });
    assert.equal(page.$['form-error'].textContent, '');
    assert.equal(page.$['ride-km'].getAttribute('aria-invalid'), null);
    assert.equal(page.rows().length, 1);
  });

  it('a wrong entry leaves earlier rides as they were', () => {
    const page = openPage();
    page.add({ date: '2026-11-20', km: '10' });
    page.add({ date: '2026-11-21', km: 'x' });
    assert.equal(page.rows().length, 1);
    assert.equal(page.stored().length, 1);
    assert.equal(page.total(), '10 km');
  });
});

describe('3. delete asks first: Cancel keeps the ride, OK removes it and lowers the total', () => {
  it('Cancel keeps the ride', () => {
    const page = openPage();
    page.add({ date: '2026-11-20', km: '10' });
    page.answer(false);
    page.clickDelete(0);
    assert.deepEqual(page.confirms, ['Delete this ride?']);
    assert.equal(page.rows().length, 1);
    assert.equal(page.total(), '10 km');
    assert.equal(page.stored().length, 1);
  });

  it('OK removes only that ride, lowers the total and saves', () => {
    const page = openPage();
    page.add({ date: '2026-11-20', km: '10' });
    page.add({ date: '2026-11-21', km: '2.5' });
    page.answer(true);
    page.clickDelete(0); // the 2026-11-21 ride, at the top
    assert.deepEqual(page.confirms, ['Delete this ride?']);
    assert.deepEqual(page.rows().map((r) => r.date), ['2026-11-20']);
    assert.equal(page.total(), '10 km');
    assert.equal(page.stored().length, 1);
  });

  it('deleting the last ride shows the empty message and 0 km', () => {
    const page = openPage();
    page.add({ date: '2026-11-20', km: '10' });
    page.clickDelete(0);
    assert.equal(page.total(), '0 km');
    assert.equal(page.$['empty-list'].hidden, false);
    assert.deepEqual(page.stored(), []);
  });

  it('a click elsewhere in the list asks nothing', () => {
    const page = openPage();
    page.add({ date: '2026-11-20', km: '10' });
    page.$['ride-list'].listeners.click({ target: page.$['ride-list'].children[0].children[0] });
    assert.deepEqual(page.confirms, []);
    assert.equal(page.rows().length, 1);
  });

  it('each Delete button names its ride for screen readers', () => {
    const page = openPage();
    page.add({ date: '2026-11-20', km: '10' });
    const button = page.$['ride-list'].children[0].children[3];
    assert.equal(button.textContent, 'Delete');
    assert.equal(button.type, 'button');
    assert.equal(button.getAttribute('aria-label'), 'Delete the ride on 2026-11-20, 10 km');
  });
});

describe('4. after a reload the rides and total are unchanged', () => {
  it('opening the page again on the same storage shows the same rides and total', () => {
    const storage = memoryStorage();
    const first = openPage({ storage });
    first.add({ date: '2026-11-20', km: '10', note: 'a' });
    first.add({ date: '2026-11-22', km: '7.25', note: 'b' });
    first.add({ date: '2026-11-21', km: '1' });
    first.clickDelete(2); // removes 2026-11-20

    const second = openPage({ storage });
    assert.deepEqual(second.rows(), first.rows());
    assert.equal(second.total(), first.total());
    assert.equal(second.total(), '8.3 km');
    assert.equal(second.$['storage-notice'].hidden, true);
  });

  it('broken saved data opens as an empty list, without a crash', () => {
    const storage = memoryStorage({ [RideLog.STORAGE_KEY]: '{not json' });
    const page = openPage({ storage });
    assert.deepEqual(page.rows(), []);
    assert.equal(page.total(), '0 km');
  });
});

describe('4b. two tabs on the same storage never lose each other\'s rides', () => {
  it('a ride added in one tab survives an add in the other', () => {
    const storage = memoryStorage();
    const tabA = openPage({ storage });
    const tabB = openPage({ storage });
    tabA.add({ date: '2026-11-20', km: '10' });
    tabB.add({ date: '2026-11-21', km: '5' });
    assert.equal(tabB.stored().length, 2);
    assert.equal(tabB.rows().length, 2);
    assert.equal(tabB.total(), '15 km');
  });

  it('a delete in one tab keeps the ride the other tab added', () => {
    const storage = memoryStorage();
    const tabA = openPage({ storage });
    const tabB = openPage({ storage });
    tabA.add({ date: '2026-11-20', km: '10' });
    tabB.add({ date: '2026-11-21', km: '5' });
    tabA.clickDelete(0); // tabA still shows only its own ride
    assert.deepEqual(tabA.stored().map((r) => r.date), ['2026-11-21']);
    assert.equal(tabA.total(), '5 km');
  });

  it('redraws when the other tab saves (the storage event)', () => {
    const storage = memoryStorage();
    let listener = null;
    const tabA = openPage({ storage, onStorageChange: (fn) => { listener = fn; } });
    const tabB = openPage({ storage });
    tabB.add({ date: '2026-11-21', km: '5' });
    listener({ key: 'something-else' });
    assert.equal(tabA.rows().length, 0, 'other keys are ignored');
    listener({ key: RideLog.STORAGE_KEY });
    assert.equal(tabA.rows().length, 1);
    assert.equal(tabA.total(), '5 km');
  });
});

describe('4c. storage unavailable: the page works for the visit and says so', () => {
  it('storage that throws when reached', () => {
    const page = openPage({ getStorage: () => { throw new Error('SecurityError'); } });
    assert.equal(page.$['storage-notice'].hidden, false);
    assert.equal(page.$['storage-notice'].textContent, "Rides can't be saved in this browser");
    assert.equal(page.handle.canSave(), false);
    page.add({ date: '2026-11-20', km: '10' });
    assert.equal(page.rows().length, 1);
    assert.equal(page.total(), '10 km');
  });

  it('no storage at all', () => {
    const page = openPage({ storage: null });
    assert.equal(page.$['storage-notice'].hidden, false);
    page.add({ date: '2026-11-20', km: '4' });
    assert.equal(page.total(), '4 km');
  });

  it('storage that reads but refuses writes still shows the saved rides', () => {
    const storage = memoryStorage({
      [RideLog.STORAGE_KEY]: JSON.stringify([{ id: 'a', date: '2026-11-20', km: 5, note: '', createdAt: 1 }])
    });
    storage.setItem = () => { throw new Error('QuotaExceededError'); };
    const page = openPage({ storage });
    assert.equal(page.rows().length, 1);
    assert.equal(page.total(), '5 km');
    assert.equal(page.$['storage-notice'].hidden, false);
  });

  it('storage that starts refusing mid-visit shows the notice and keeps the ride on the page', () => {
    const storage = memoryStorage();
    const page = openPage({ storage });
    assert.equal(page.$['storage-notice'].hidden, true);
    storage.setItem = () => { throw new Error('QuotaExceededError'); };
    page.add({ date: '2026-11-20', km: '3' });
    assert.equal(page.rows().length, 1);
    assert.equal(page.$['storage-notice'].hidden, false);
    assert.equal(page.handle.canSave(), false);
  });
});

describe('5. the total shows at most 1 decimal, in km', () => {
  it('formats totals', () => {
    assert.equal(Page.formatTotal(0), '0 km');
    assert.equal(Page.formatTotal(50), '50 km');
    assert.equal(Page.formatTotal(54.56), '54.6 km');
    assert.equal(Page.formatTotal(12.34), '12.3 km');
    assert.equal(Page.formatTotal(0.04), '0 km');
    assert.equal(Page.formatTotal(NaN), '0 km');
  });

  it('rounds the page total of 12.34 + 0.33 to 12.7 km', () => {
    const page = openPage();
    page.add({ date: '2026-11-20', km: '12.34' });
    page.add({ date: '2026-11-21', km: '0.33' });
    assert.equal(page.total(), '12.7 km');
    assert.match(page.total(), /^\d+(\.\d)? km$/);
    assert.equal(page.rows()[1].km, '12.34 km', 'each ride keeps the distance as typed');
  });

  it('today is the visitor\'s local date as YYYY-MM-DD', () => {
    assert.equal(Page.todayLocal(new Date(2026, 0, 5, 23, 59)), '2026-01-05');
  });
});

describe('6. works from file:// with no server and no build step', () => {
  const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');

  it('index.html loads plain scripts and the stylesheet by relative path, rides.js first', () => {
    const scripts = [...html.matchAll(/<script\b([^>]*)>/g)].map((m) => m[1]);
    assert.deepEqual(scripts.map((attrs) => (attrs.match(/src="([^"]+)"/) || [])[1]), ['rides.js', 'app.js']);
    scripts.forEach((attrs) => assert.doesNotMatch(attrs, /type="module"/, 'module scripts are blocked on file://'));
    assert.match(html, /<link rel="stylesheet" href="styles.css">/);
    assert.doesNotMatch(html, /(src|href)="(https?:)?\/\//, 'nothing loaded from the network');
  });

  it('index.html has every element app.js looks up', () => {
    PAGE_IDS.forEach((id) => assert.match(html, new RegExp('id="' + id + '"'), id));
    assert.match(html, /id="storage-notice"[^>]*hidden/, 'the storage notice starts hidden');
  });

  it('app.js uses no import, fetch or other request', () => {
    const source = fs.readFileSync(path.join(ROOT, 'app.js'), 'utf8');
    assert.doesNotMatch(source, /\bimport\b|\bfetch\(|XMLHttpRequest|\brequire\(/);
  });

  it('as browser scripts, rides.js then app.js start the page with window.localStorage', () => {
    const doc = fakeDocument();
    const storage = memoryStorage();
    const window = { document: doc, localStorage: storage, confirm: () => true };
    const context = vm.createContext({ window });
    vm.runInContext(fs.readFileSync(path.join(ROOT, 'rides.js'), 'utf8'), context, { filename: 'rides.js' });
    vm.runInContext(fs.readFileSync(path.join(ROOT, 'app.js'), 'utf8'), context, { filename: 'app.js' });
    assert.equal(typeof window.RideLogPage, 'object');
    assert.equal(doc.byId['total-km'].textContent, '0 km');

    doc.byId['ride-date'].value = '2026-11-20';
    doc.byId['ride-km'].value = '9';
    doc.byId['ride-form'].listeners.submit({ preventDefault() {} });
    assert.equal(doc.byId['total-km'].textContent, '9 km');
    assert.equal(JSON.parse(storage.data[RideLog.STORAGE_KEY]).length, 1);
    assert.equal(storage.data['ride-log.probe'], undefined, 'the storage check leaves nothing behind');
  });
});

describe('7. README explains how to open the page and run npm test', () => {
  it('mentions opening index.html from disk and npm test', () => {
    const readme = fs.readFileSync(path.join(ROOT, 'README.md'), 'utf8');
    assert.match(readme, /index\.html/);
    assert.match(readme, /file:\/\//);
    assert.match(readme, /npm test/);
  });
});
