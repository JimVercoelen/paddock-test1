# Data

**Analysis Date:** 2026-12-01

## Storage

Browser `localStorage`, key `ride-log.rides`. No server or database.

## Model

A JSON list of rides:

| Field | Type | Notes |
|-------|------|-------|
| `id` | string | unique (random UUID) |
| `date` | string | `YYYY-MM-DD`, a real calendar date |
| `km` | number | > 0, stored as typed (decimals allowed) |
| `note` | string | optional, trimmed, `''` when empty |
| `createdAt` | number | ms since epoch; breaks ties on the same date |

## Access

Only through `RideLog.load(storage)` / `RideLog.save(storage, rides)` in `rides.js`. `load` skips bad JSON, bad entries and repeated ids and never throws; `save` returns `false` when storage refuses.

## Migrations

None.

---

*Data analysis: 2026-12-01 (updated by RIDE-2)*
