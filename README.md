# Turfwise

A lawn-care application tracker — products library, per-zone tracking, and
season nitrogen accounting. Built with React + Vite. Data is stored locally
in the browser, so it works fully offline with no backend.

## Requirements
- Node.js 18 or newer (includes npm)

## Run locally
```bash
npm install
npm run dev
```
Open the URL Vite prints (usually http://localhost:5173).

## Build for production
```bash
npm run build      # outputs the static site to ./dist
npm run preview    # optional: preview the built site locally
```

## Deploy to Cloudflare Pages
1. Push this folder to a GitHub (or GitLab) repository.
2. Cloudflare dashboard → Workers & Pages → Create → Pages → connect the repo.
3. Build settings:
   - Framework preset: **Vite**
   - Build command: `npm run build`
   - Build output directory: `dist`
4. Deploy. You'll get a `*.pages.dev` URL.
5. Pages project → Custom domains → add `turfwise.app`. If the domain is
   registered in the same Cloudflare account, DNS and HTTPS are wired up
   automatically.

## Where data lives
All data is saved in the browser via `localforage` (IndexedDB), keyed under
`turflog:*`. It is per-device and per-browser — clearing site data wipes it,
and it does not sync between devices. See `src/storage.js`; it recreates the
`window.storage` API the app uses, so `src/App.jsx` needs no changes.

To add cross-device sync later, swap `src/storage.js` to read/write a backend
(e.g. Supabase or Cloudflare D1) behind the same get/set/delete/list methods.

## Next steps (optional)
- **Installable PWA:** add a web manifest + service worker (e.g. the
  `vite-plugin-pwa` package) to make it installable to the home screen.
- **Native apps:** wrap the built site with Capacitor to ship to the
  App Store and Google Play without changing this codebase.

## Upgrading
Pinned to React 18 / Vite 5 for stability. To move to newer majors, bump the
versions in `package.json` and run `npm install`.

## Moving to Claude Code

This project is set up for Claude Code. Open the folder there and start with
`CLAUDE.md` and `docs/CLAUDE_CODE_FIRST_TASK.md`. The brand sheet for icons and
splash screens is in `/brand`.
