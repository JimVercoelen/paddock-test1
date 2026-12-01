<!-- refreshed: 2026-12-01 -->
# Architecture

**Analysis Date:** 2026-12-01

## System Overview

```text
┌──────────────────────────────────────────────┐
│ Page: `index.html` + `style.css`             │
└──────────────────────┬───────────────────────┘
                       │ DOM events
                       ▼
┌──────────────────────────────────────────────┐
│ UI layer: `app.js` (DOM only, copy, focus)   │
└──────────────────────┬───────────────────────┘
                       │ window.RideLog.*
                       ▼
┌──────────────────────────────────────────────┐
│ Logic: `rides.js` (pure, no DOM)             │
└──────────────────────┬───────────────────────┘
                       │ storage.getItem/setItem
                       ▼
┌──────────────────────────────────────────────┐
│ localStorage key `rideLog.rides.v1`          │
└──────────────────────────────────────────────┘
```

## Pattern Overview

**Overall:** a static single page with two classic scripts: a pure logic module and a thin DOM layer.

**Key Characteristics:**
- No modules, no build: `rides.js` then `app.js` as plain `<script>` tags so `file://` works (`index.html:57`)
- `rides.js` is a UMD-style IIFE: `module.exports` in Node, `window.RideLog` in the browser (`rides.js:186`)
- Storage is injected (`loadRides(storage)`, `saveRides(storage, rides)`), so tests pass a fake

## Layers

**Logic (`rides.js`):**
- Validation (`parseRideInput`, `rides.js:72`), shape check (`isValidRide`, `rides.js:105`), sort, total, format, remove, load, save
- Depends on nothing; returns result objects (`{ ok, ride }` / `{ ok: false, errors }`), never throws on bad input or storage
- Used by `app.js` and `test/rides.test.js`

**UI (`app.js`):**
- Owns all user-facing text (`COPY`, `app.js:14`), rendering (`render`, `app.js:148`), field errors, the save-failed banner and focus
- Builds rows with `createElement`/`textContent` only (`renderRow`, `app.js:101`)

## Data Flow

### Add a ride

1. Submit handler reads the three inputs (`app.js:198`)
2. `RideLog.parseRideInput` validates; on errors `showErrors` fills the lines and focuses the first failing field (`app.js:171`)
3. Reloads what is stored now and appends, so another tab's rides survive (`app.js:214`)
4. `saveRides`; on failure show the banner and keep the typed values (`app.js:216`)
5. On success re-render, clear km and note, focus km (`app.js:222`)

### Delete a ride

1. Delegated click on `button.del` in the list (`app.js:248`)
2. `window.confirm` with the ride's date and km; Cancel stops
3. Remove from freshly loaded rides, save, re-render, move focus (`focusAfterDelete`, `app.js:241`)

### Other tab changed the rides

- `storage` event for `rideLog.rides.v1` (or a clear) reloads and re-renders (`app.js:275`)

**State Management:**
- One module-level `rides` array in `app.js:73`, replaced (never mutated) after each successful save

## Entry Points

- `index.html`: the page; `app.js` runs its setup at load (`app.js:281`)
- `rides.js` via `require('./rides.js')` in tests

## Architectural Constraints

- **No DOM in `rides.js`, no dependencies:** enforced by tests (`test/rides.test.js:343`)
- **Classic scripts only:** ES modules would break opening the page from a file
- **Global state:** `window.RideLog` and the `rides` / `storage` variables inside the `app.js` IIFE

## Anti-Patterns

### Logic in the UI layer

**What happens:** validation or number formatting written inside `app.js`.
**Why it's wrong:** it can't be unit-tested in Node and drifts from the stored-data rules.
**Do this instead:** add a function to `rides.js`, export it on `RideLog` (`rides.js:172`), test it in `test/rides.test.js`.

### `innerHTML` with ride data

**What happens:** building rows from strings.
**Why it's wrong:** notes are free text; e2e checks they render as text (`e2e/rides.spec.js:123`).
**Do this instead:** `createElement` + `textContent` as in `renderRow` (`app.js:101`).

## Error Handling

**Strategy:** return values, not exceptions. Storage failures become `[]` on load and `{ ok: false }` on save (`rides.js:144`, `rides.js:163`); the UI turns them into the banner or leaves the list unchanged.

## Cross-Cutting Concerns

**Validation:** `parseRideInput` error codes, mapped to copy in `app.js:15`
**Accessibility:** labels, `aria-invalid`, `aria-describedby`, `role="alert"` banner, named Delete buttons
**Authentication:** none

---

*Architecture analysis: 2026-12-01*
