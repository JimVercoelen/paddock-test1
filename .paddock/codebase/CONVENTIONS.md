# Coding Conventions

**Analysis Date:** 2026-12-06

## Current state

- TypeScript strict, ES modules, named exports, one concern per file in `src/`.
- Money is always whole cents (`number`, safe integer); shown only through `formatEuro()`.
- Colours, sizes and fonts come from the CSS variables in `src/styles.css`; no hard-coded colours in screens.
- Storage access never throws to the caller: unreadable data returns `null`, a refused save returns `false`.
- Tests sit next to the code as `*.test.ts`.
- No linter or formatter config yet; `tsc --noEmit` (strict, no unused locals) is the gate.

---

*Convention analysis: 2026-12-06*
