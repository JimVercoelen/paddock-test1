# Trips

Friends on a weekend trip keep their costs in one place, each split equally among the people who joined it.
A small page in plain TypeScript built with Vite. The trip is saved in the browser on the device: no server, no accounts.

## Commands

| Command | What it does |
| --- | --- |
| `npm ci` | Install (Node 24, see `.nvmrc`) |
| `npm run dev` | Run the page locally at http://localhost:5173/ |
| `npm test` | Run its own tests once (`npm run test:watch` keeps watching) |
| `npm run build` | Type check and build the page into `dist/` |

## Publishing

Every change that lands on `main` is tested, built and published to GitHub Pages by `.github/workflows/publish.yml`.
Every pull request and branch push runs the tests (`.github/workflows/test.yml`).

// Changed on main by the live run to cause a conflict.
