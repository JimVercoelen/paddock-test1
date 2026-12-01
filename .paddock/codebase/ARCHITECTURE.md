<!-- refreshed: 2026-12-01 -->
# Architecture

**Analysis Date:** 2026-12-01

## System Overview

```text
┌───────────── browser page (planned) ─────────────┐
│  app.js (DOM)  ──calls──>  rides.js (RideLog)    │
│        │                        │ load / save     │
│        └────────────────> localStorage            │
└──────────────────────────────────────────────────┘
Node: test/rides.test.js ──require──> rides.js
```

## Component Responsibilities

| Component | Responsibility | File |
|-----------|----------------|------|
| RideLog | validate, addRide, deleteRide, sortRides, totalKm, load/save through a passed-in storage. Pure apart from load/save; never touches the DOM. | `rides.js` |
| Tests | Its own tests for RideLog | `test/rides.test.js` |

## Patterns

- `rides.js` uses a small wrapper: `module.exports` when `module` exists, otherwise `window.RideLog`. This keeps it loadable from `file://` (no ES modules) and from Node.
- Functions return new arrays and never change the list passed in.
- `validate` returns `{ ok: true, value }` or `{ ok: false, errors: { date?, km?, note? } }` with messages ready to show.

---

*Architecture analysis: 2026-12-01 (updated by RIDE-2)*
