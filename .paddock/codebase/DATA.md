# Data

**Analysis Date:** 2026-12-01

## Storage

- Browser `localStorage`, one key: `rideLog.rides.v1` (`rides.js:11`)
- Value: a JSON array of rides
- Per browser and per origin: the page from `file://` and from a website keep separate lists (README)
- No server, no database, no sync

## Model

**Ride** (checked by `isValidRide`, `rides.js:105`):
- `id`: non-empty string, `<createdAt base36>-<random>` (`rides.js:59`)
- `date`: `YYYY-MM-DD`, a real calendar date (`isISODate`, `rides.js:23`)
- `km`: finite number > 0, stored as entered (comma accepted on input, `rides.js:16`)
- `note`: string, trimmed, at most 140 characters (`NOTE_MAX`, `rides.js:12`), may be empty
- `createdAt`: ms timestamp, the tie-break for sorting

**Derived, never stored:**
- Order: date newest first, then `createdAt` newest first (`sortRides`, `rides.js:115`)
- Total: sum of `km` (`totalKm`), shown with at most 2 decimals (`formatKm`)

## Migrations

- None. The version lives in the key name (`.v1`). A shape change needs a new key and a read-and-convert step in `loadRides` (`rides.js:144`).
- Invalid entries are skipped on load, broken JSON or a non-array reads as `[]`.

## Access

- Reads: `RideLog.loadRides(storage)` at page load (`app.js:73`), before every save (`app.js:214`, `app.js:262`) and on the `storage` event (`app.js:277`)
- Writes: `RideLog.saveRides(storage, rides)` after an add or a delete; never throws, returns `{ ok: false, error }` on quota or blocked storage
- Only `rides.js` touches the key; `app.js` passes in `window.localStorage` or a fallback that fails every save (`app.js:43`)

## Seeds and fixtures

- No seed data. Tests build rides with the `ride()` factory (`test/rides.test.js:23`) or add them through the form (`e2e/helpers.js:23`).

---

*Data analysis: 2026-12-01*
