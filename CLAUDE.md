# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this is
A local-first lawn-care tracker: products library, per-zone tracking, and season nitrogen accounting, plus a planned AI advisor. Built as a single React component — no backend yet.

## Stack
- React 18 + Vite 5
- localforage (IndexedDB) for persistence
- Deploy target: Cloudflare Pages at `turfwise.app`
- No linting or test suite is configured yet.

## Commands
```bash
npm install       # install deps (Node 18+ required)
npm run dev       # local dev server
npm run build     # production build → ./dist
npm run preview   # preview the built site
```

## Architecture

### Single-file app
`src/App.jsx` is the entire application — one default-exported `App` component, all state, all CSS in a template string, and three embedded base64 brand images (`LOGO_SRC`, `WORDMARK_SRC`, `GRASS_MASK`). Do not split it into modules without a deliberate, fully-tested refactor.

### Persistence layer
`src/main.jsx` imports `./storage` **before** `<App/>`. This installs `window.storage` (backed by localforage/IndexedDB), which `App.jsx` calls as `window.storage.get/set(key, value)`.

- Primary key: `turflog:data:v2` (legacy: `turflog:applications:v1`)
- Saved blob: `{ apps, zones, nTarget, products, place, pseed, theme }`
- `PSEED` (const in App.jsx) gates product backfill/migration on load — bump it whenever the default products list changes.
- To add cloud sync: change **only** `src/storage.js`. `App.jsx` must not need edits.

### Data model
- `apps[]` — log entries; `kind`: `"application"` (product applied) or `"activity"` (mow, aerate, etc.). Application fields: `date, productId, category, zoneId, npk, ai, lbRate, rateMode (low|high|custom), area, amountUsed, unit, target, weather, next, notes`.
- `zones[]` — `{ id, name, area (sqft), grass, sun, mow }`
- `products[]` — `{ id, name, category, npk, ai, unit, rLow, rHigh, rate, purpose, buy }`
- Categories: `fertilizer | preemergent | postemergent | fungicide | insecticide | soil | other`
- `place` — `{ zip, zone }`; ZIP → USDA hardiness zone via `phzmapi.org` (must degrade gracefully; CORS from deployed origin is unverified).
- Nitrogen accounting: derived from `rate × area` against `nTarget` (lb N / 1,000 sqft).

## Conventions
- Brand colors in the `C` object + CSS variables: pine `#103B2F`, pine-dark `#0B2C23`, lime `#C6E377`, ivory `#F5F3EF`, ink `#222222`.
- UI copy is sentence case.

## Locked architectural decisions (from ROADMAP.md)
- Hosting: Cloudflare Pages (free tier); framework preset Vite, build output `dist`.
- PWA before native; Capacitor for app-store wrapping when the time comes — no rewrite.
- **AI advisor (Stage 4):** app → Cloudflare Worker → Anthropic API → back. The API key lives **only** in the Worker, never in client code. Recommended models: `claude-sonnet-4-6` for advice quality, `claude-haiku-4-5` to minimize cost. Use prompt caching (the lawn profile repeats per request).

## Known TODOs
- Externalize embedded base64 logos into `/public` as real files — shrinks the JS bundle.
- Verify phzmapi CORS from `turfwise.app`; add a fallback or Cloudflare Worker proxy if blocked.
