# Trip costs

A small page for a weekend trip with 3 to 8 friends: one organiser notes the costs, and the page works out who pays whom. Everything is kept in this browser; there is no server and no accounts.

## Stack

- Vite, Preact and TypeScript
- Vitest with Testing Library for its own tests

## Commands

- `npm install`
- `npm run dev`: the page on http://localhost:5173/
- `npm test`: its own tests (also run on every push and pull request)
- `npm run build`: type check and build into `dist/`

## Folders

- `src/trip/`: the trip and its rules (`model.ts`), and saving it in the browser (`storage.ts`)
- `src/format/`: how amounts are shown ("€ 1.234,56")
- `src/components/`: the page frame and the shared parts
- `src/screens/`: one file per screen
