# Data

**Analysis Date:** 2026-12-08

## Storage
Browser `localStorage`, one JSON string under key `trips.trip` (`js/trip.js:3`). No server or database.

## Model
One trip, checked on load by `isTrip` (`js/trip.js:91`):
```
trip  { version: 1, name, people: [person], costs: [cost] }
person { id, name }                       // 3 to 8 people, unique names (case-insensitive)
cost   { id, what, cents, paidBy, joined: [personId] }   // cents: whole positive integer
```
- Ids come from `newId()` (`js/trip.js:16`)
- `joined` keeps the trip's order of people
- Balances and payments are derived, never stored (`balances:250`, `settleUp:271`)
- A person who paid for or joined a cost can't be removed (`lockedPeople:64`)

## Migrations
None. `version: 1` is written but not read; an unreadable or invalid saved trip loads as `null` and the user starts over.

## Access
- Read: `loadTrip` at start and on the `storage` event (`js/app.js:48,528`)
- Write: `saveTrip` after setup and every cost change (`js/app.js:192,371`); `clearTrip` on "Start a new trip"
- No seeds or fixtures; tests build trips in code

---
*Data analysis: 2026-12-08*
