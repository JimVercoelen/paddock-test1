# Ride log

A tiny, private ride log: add rides (date, distance in km, an optional note), see them newest first with the total distance, and delete one when needed. Rides stay in your browser's localStorage; there is no account, server or build step.

## Open the page

Open `index.html` in a browser: double-click it, or drag it onto a browser window. It runs straight from disk (`file://`), no server needed. Any static host works too.

If the browser can't save (private mode, storage turned off or full), the page still works for that visit and shows "Rides can't be saved in this browser".

## Run the tests

Needs Node.js 18 or newer; there is nothing to install.

```sh
npm test
```

This runs Node's built-in test runner (`node --test`) on everything in `test/`.

## Files

| File | What it is |
|---|---|
| `index.html` | The page: form, error line, total and ride list |
| `styles.css` | The page's styles |
| `app.js` | The page code: reads the form, asks before deleting, saves and redraws |
| `rides.js` | The logic (check input, add, delete, sort, total, load and save), no DOM |
| `test/` | The tests |
