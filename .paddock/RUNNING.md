# Running the trip page

## Before the first run

- `npm install`

## Run

- `npm run dev`: the page on http://localhost:5173/ (no env values, no server: the trip is kept in the browser).
- `npm test`: its own tests.
- `npm run test:e2e`: the checks through the screens (Playwright, in `e2e/`); it starts the page on port 5180 by itself. First time on a computer: `npx playwright install chromium`.
