# Data

**Analysis Date:** 2026-12-06

## Storage

One trip in the browser's `localStorage` on the device, key `trips.trip.v1`, as JSON. No server, no database.
On start the page calls `navigator.storage.persist()` so the browser keeps the data (`src/storage.ts`).

## Model

`src/trip.ts`: `Trip { name, friends: Friend[], costs: Cost[] }`, `Friend { id, name }`,
`Cost { id, what, amountCents (whole cents), paidBy (friend id), joinedBy (friend ids, in order) }`.

## Migrations

None yet. The `v1` in the key marks the shape; a later shape gets a new key and a move-over step.
A missing, broken or wrongly shaped saved trip loads as `null` and the page starts fresh.

## Access

`loadTrip()`, `saveTrip()`, `clearTrip()` in `src/storage.ts`; each takes the `Storage` to use (tests pass their own).

---

*Data analysis: 2026-12-06*
