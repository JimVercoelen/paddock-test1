# Technology Stack

**Analysis Date:** 2026-12-01

## Languages

- Plain JavaScript (ES5-style syntax in `rides.js` so it runs as a classic browser script without a build step).

## Runtime

- Browser: plain `<script>` tags, works from `file://` (no ES modules).
- Node >= 18 for the tests only.

**Package Manager:**
- npm. `package.json` at the root, no dependencies, so no lockfile.

## Frameworks

None. Tests use Node's built-in `node:test` and `node:assert`.

## Commands

| What | Command |
|------|---------|
| Run the tests | `npm test` (runs `node --test`) |

## Configuration

**Environment:**
- No config files and no `.env*` files.

## Platform Requirements

**Production:**
- No deploy target yet; the page is a static file.

---

*Stack analysis: 2026-12-01 (updated by RIDE-2)*
