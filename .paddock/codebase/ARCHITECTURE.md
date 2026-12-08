<!-- refreshed: 2026-12-08 -->
# Architecture

**Analysis Date:** 2026-12-08

## System Overview

```text
┌────────────────────────────────────────────┐
│ Screens  `js/app.js`                        │
│ setup · frame (Costs, Balances) · cost form │
└───────────────────┬────────────────────────┘
                    ▼
┌────────────────────────────────────────────┐
│ Rules  `js/trip.js` (pure, no DOM)          │
│ validate · costs · balances · settleUp      │
└───────────────────┬────────────────────────┘
                    ▼
┌────────────────────────────────────────────┐
│ Browser localStorage  key `trips.trip`      │
└────────────────────────────────────────────┘
```

## Pattern
- Two-layer static page: screens call pure functions; the rules file never touches the DOM (`js/trip.js:1`), so tests import it directly.
- Trip data is immutable-style: `addCost`, `updateCost`, `removeCost` return a new trip (`js/trip.js:203-216`).
- Balances and payments are worked out on each render and never stored (`js/app.js:450`).

## Layers
**Rules:** `js/trip.js`. Validation (`validateDraft:30`, `validateCost:181`), amounts in whole cents (`parseAmount:153`, `formatAmount:164`), equal split with leftover cents to the first joiners (`splitCost:236`), `balances:250`, fewest-payments `settleUp:271` (subset DP, max 16 open people).
**Screens:** `js/app.js`. One `state` object (`:47`), `render()` picks the view (`:515`): `setup` (`renderSetup:79`), `cost` (`renderCost:266`), else the frame with tabs Costs and Balances (`renderFrame:485`).

## Data Flow: add a cost
1. User fills the form; `oninput` writes into `state.cost` (`js/app.js:292`)
2. `submitCost` runs `validateCost`, then `addCost` or `updateCost` (`js/app.js:381-400`)
3. `commit` calls `saveTrip`; on success sets `state.trip` and returns to the list, else shows `SAVE_FAILED` (`js/app.js:370`)

## Multi-tab sync
A `storage` event listener reloads the trip and re-renders without losing the typed field (`js/app.js:525`).

## Entry Points
- `index.html` loads `js/app.js`, which renders into `#app` at load (`js/app.js:521`)

## Constraints
- **Global state:** module-level `state`, `closeSheet`, `counter` in `js/app.js:47`, `js/app.js:200`, `js/trip.js:15`
- **Text safety:** all user text goes in through `textContent` or text nodes, never HTML (`js/app.js:2`); `icon()` uses `innerHTML` only on the fixed `ICONS` table (`js/app.js:42`)
- People limits: `MIN_PEOPLE` 3, `MAX_PEOPLE` 8 (`js/trip.js:4-5`); `settleUp` throws above 16 open people

## Error Handling
- Rules return `{ ok, errors }`; they throw only for impossible states (`applyDraft`, `updateCost`, `settleUp`), and screens catch and fall back to the saved trip
- Storage failures return `false`/`null`, never throw

---
*Architecture analysis: 2026-12-08*
