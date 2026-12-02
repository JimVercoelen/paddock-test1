# Trips

A small, phone-first web page for friends planning a weekend trip together: the group, the plan
and the shared costs in one place, and who owes whom at the end. Everything is saved in the
browser on one phone; there is no server.

Built with Vite, React and TypeScript.

## Run it

Needs Node.js 24.15 or newer (22.22.2+ also works).

```sh
npm install
npm run dev
```

Then open http://localhost:5173.

## Tests

| What                                                            | Command                |
| --------------------------------------------------------------- | ---------------------- |
| Its own tests (Vitest, watch mode: `npm run test:watch`)        | `npm test`             |
| Checks through the screens (Playwright, starts the page itself) | `npm run test:e2e`     |
| Lint                                                            | `npm run lint`         |
| Type check                                                      | `npm run typecheck`    |
| Formatting (fix with `npm run format`)                          | `npm run format:check` |

Before the first screen check on a machine, install the browser once:

```sh
npx playwright install chromium
```

Every pull request runs all of the above (`.github/workflows/ci.yml`).

## Layout

| Path                | Holds                                         |
| ------------------- | --------------------------------------------- |
| `src/`              | The page: `App.tsx`, the look in `styles.css` |
| `src/**/*.test.tsx` | Its own tests, next to the code they test     |
| `e2e/`              | Checks through the screens                    |

## The look

The design's colours and shapes live as CSS variables in `src/styles.css`: teal for actions
(`--color-action`), green for "gets back" (`--color-gets-back`), red for "owes"
(`--color-owes`), the system font, and rounded white cards (`.card`) on a warm grey page. Use
those instead of new colours.

// Changed on main by the live run to cause a conflict.
