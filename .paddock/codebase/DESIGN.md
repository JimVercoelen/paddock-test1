# Design

**Analysis Date:** 2026-12-08

All tokens and styles are in `css/style.css`; one stylesheet, no framework.

## Theme (`css/style.css:1-15`)
| Token | Value |
|---|---|
| `--paper` | #F6F4EF (page) |
| `--card` | #FFFFFF |
| `--line` | #E6E2D9 |
| `--text` | #1C2321 |
| `--quiet` | #6B746F |
| `--green` / `--green-light` | #1F6F54 / #E3F0EA |
| `--red` / `--red-light` | #B4472E / #FBEBE6 |
| `--edge` / `--gap` | 20px / 8px |
| `--app-width` | 430px |
- Radius: inputs 14px, cards 20px, buttons and chips 999px (pill)
- Shadow: only a 1px outline of the column on wide screens (`:48`) and a focus ring `0 0 0 3px var(--green-light)` (`:124`)
- Colours not in tokens: wide-screen body #ECE9E2 (`:47`)

## Fonts
- System stack `--font` (`:14`): -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, system-ui. No font files.
- Numbers use `font-variant-numeric: tabular-nums` (`.amount`, `:32`)

## Text styles
- Body 16px/1.4 (`:24`); screen titles 22px bold (`:68`, `:93`)
- Big total 36px bold (`:270`); amount field 24px semibold (`:338`)
- Field label and small text 13px, colour `--quiet` (`:109`, `:314`)
- Buttons 600 weight

## Components (`css/style.css`, built in `js/app.js`)
- Buttons: `.button` 56px pill with `-main` (dark), `-danger` (red), `-quiet`; `.button-text-danger`; `.button-add` dashed (`:145-176`)
- `.input` 52px; `.amount-field` 64px with € prefix (`:115`, `:318`)
- `.chip` pick one (solid green) or `.chip-multi` pick several (light green with tick) (`:344-359`)
- `.green-card` summary card; `.list-card` with `.list-row` and `.initial` circle (`:262-315`)
- `.tabs` bottom bar, Costs and Balances (`:195`)
- `.sheet` bottom sheet that asks first, over `.backdrop` (`:221`, `askFirst` in `js/app.js:203`)
- `.empty-panel` dashed box (`:186`)
- Refused fields use `.refused` (red border, light red fill) with `.message` text

## Icons
Inline SVG paths in the `ICONS` table (`js/app.js:14`): back, pencil, close, costs, tick, balances. Add one by adding a key there and calling `icon('name')`; stroke `currentColor`, viewBox 24.

## Layout
- One phone-width column, max 430px, centred (`.app`, `:35`)
- From 600px wide the page gets a darker backdrop and a 1px outline (`:46`); nothing else changes
- Safe-area insets used for notches (`env(safe-area-inset-*)`)
- Tap targets at least 44px (tested); reduced motion turns off animations (`:253`)

---
*Design analysis: 2026-12-08*
