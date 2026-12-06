# Technology Stack

**Analysis Date:** 2026-12-06

## Languages

TypeScript (strict), plain DOM, no screen framework. CSS in `src/styles.css`.

## Runtime and package manager

- Node 24 (`.nvmrc`), npm with `package-lock.json`.
- Vite 8 (dev server and build), Vitest 5 with jsdom (tests), TypeScript 5 (type check only).

## How to run, build and deploy

- `npm run dev`: local page at http://localhost:5173/.
- `npm run build`: `tsc --noEmit`, then `vite build` into `dist/` with base `/paddock-test1/`.
- Deploy: `.github/workflows/publish.yml` publishes `dist/` to GitHub Pages on every push to `main`.

---

*Stack analysis: 2026-12-06*
