# Codebase Structure

**Analysis Date:** 2026-12-06

## Directory Layout

```
paddock-test1/
├── .github/workflows/   # test.yml (every change), publish.yml (main → GitHub Pages)
├── .paddock/            # code map, run.json + RUNNING.md (how to run the page)
├── index.html           # page shell, loads src/main.ts
├── src/
│   ├── main.ts          # entry: loads the trip, renders the frame, asks to keep data
│   ├── frame.ts         # page frame: title, back link, bottom main button
│   ├── styles.css       # the shared look (CSS variables) and frame styles
│   ├── money.ts         # formatEuro(cents) → "€80.20"
│   ├── trip.ts          # Trip / Friend / Cost types and isTrip()
│   ├── storage.ts       # load / save / clear the trip, askToKeepData()
│   └── *.test.ts        # tests next to the code they cover
├── vite.config.ts       # build base and test settings
└── tsconfig.json
```

## Where to Add New Code

- A screen: its own `src/<screen>.ts` that renders into `renderFrame()`; tests next to it.
- The sums (split, balances, settle up): `src/` modules without DOM, tests next to them.

---

*Structure analysis: 2026-12-06*
