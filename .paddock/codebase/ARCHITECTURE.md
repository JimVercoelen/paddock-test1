<!-- refreshed: 2026-12-06 -->
# Architecture

**Analysis Date:** 2026-12-06

## System Overview

A static page that runs entirely in the browser. GitHub Pages serves the built files; the trip is kept in the browser's storage on the device.

## Entry Points

- `index.html` loads `src/main.ts`.
- `src/main.ts` loads the saved trip (`src/storage.ts`), renders the page frame (`src/frame.ts`) and asks the browser to keep its data.

## Where to start

Screens render their content into `renderFrame()` and save every change with `saveTrip()`. Money is whole cents everywhere and shown with `formatEuro()`.

---

*Architecture analysis: 2026-12-06*
