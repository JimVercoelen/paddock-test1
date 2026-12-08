# Coding Conventions

**Analysis Date:** 2026-12-08

## Naming
- Functions and variables camelCase; constants UPPER_SNAKE (`STORAGE_KEY`, `MAX_PEOPLE`)
- User-facing messages live in exported objects (`MESSAGES`, `COST_MESSAGES`, `js/trip.js:7,138`); reuse them, tests compare against them

## Style
- ES modules, named exports only, no default exports
- 2-space indent, single quotes, semicolons, trailing commas in multi-line literals
- No formatter or linter configured

## Patterns to follow
- Keep `js/trip.js` free of DOM and `window`; pass `storage` in as an argument (`loadTrip(storage)`)
- Money is whole cents (integers); parse with `parseAmount`, show with `formatAmount` (`€12.50`)
- Rule functions return new objects and `{ ok, errors }` results; don't mutate a saved trip
- Build DOM with `h(tag, attrs, ...children)` (`js/app.js:23`); text via text nodes only, never HTML strings
- Accessibility: roles and `aria-*` on tabs, chips, dialogs; move focus after render
- Every tappable thing is at least 44px high (enforced by a test)
- Copy is short, plain English; no long dashes

## Comments
- A short comment above a function says what it does and returns (`/** … */`); inline comments explain why

## Error Handling
- Wrap storage calls in try/catch and return `false`/`null` (`js/trip.js:102-134`)

---
*Convention analysis: 2026-12-08*
