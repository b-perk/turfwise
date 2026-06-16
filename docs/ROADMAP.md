# Turfwise — roadmap & decisions

The single source of truth for where this project is headed and the choices
already made, so nothing gets re-litigated.

## Locked decisions
- Domain: `turfwise.app` (`.app` is a Google TLD — HTTPS is enforced by browsers).
- Registrar: Cloudflare Registrar (at-cost, free WHOIS privacy) — or Porkbun if
  `.app` isn't offered there, pointing nameservers to Cloudflare.
- Hosting: Cloudflare Pages (free tier, unlimited bandwidth, deploys from Git).
- Storage today: local-first via localforage (IndexedDB), keyed `turflog:*`.
- Mobile strategy: PWA first (free), then Capacitor for the app stores (no rewrite).

## Stage 1 — Ship the web app  (do first)
1. Confirm the project builds: `npm install && npm run build` produces `dist/`.
2. Push to a GitHub repo.
3. Cloudflare dashboard -> Workers & Pages -> Create -> Pages -> connect the repo.
   - Framework preset: Vite
   - Build command: `npm run build`
   - Build output directory: `dist`
4. Register `turfwise.app` at Cloudflare, then Pages -> Custom domains -> add it.
   DNS + SSL wire up automatically.

## Stage 2 — Installable PWA
- Add a web manifest + service worker (e.g. the `vite-plugin-pwa` package).
- Use the brand mark for the app icon (see /brand) and a pine theme color.
- Result: "Add to Home Screen" gives an offline, app-like experience for free.

## Stage 3 — Accounts + cloud sync (the real product lift)
- Stand up a backend so data follows a user across devices.
- Recommended: a Cloudflare Worker + storage (D1 or KV), or Supabase.
- Implementation: change ONLY `src/storage.js` to talk to the backend behind the
  same get/set/delete/list methods. The app code stays the same.

## Stage 4 — AI advisor (chat with Claude)
Goal: user asks lawn questions; Claude reads their lawn profile (zones, history,
nitrogen, USDA zone, location) and gives specific, label-safe recommendations.
- Architecture: app -> your Cloudflare Worker -> Anthropic Messages API -> back.
- CRITICAL: the Anthropic API key lives ONLY in the Worker, never in the browser.
- Build the request: a system prompt describing the lawn profile + recent
  applications, then the user's question. Stream the reply into a chat panel.
- Models (per-million-token rates, mid-2026): Haiku 4.5 $1/$5, Sonnet 4.6 $3/$15,
  Opus 4.8 $5/$25. Use `claude-sonnet-4-6` for advice quality, `claude-haiku-4-5`
  to minimize cost. A single question is roughly a fraction of a cent to a few cents.
- Optimizations: prompt caching (the profile repeats), cap output length.
- Nice extension: have Claude return STRUCTURED recommendations (tool use) that
  the app turns into a pre-filled log entry or reminder.
- Responsibility: frame output as guidance, defer to the product label and local
  regulations for any chemical rate; note data sent to the API in the privacy policy.

## Stage 5 — Native apps (App Store + Google Play)
- Wrap the built site with Capacitor (`@capacitor/core`, `@capacitor/ios`,
  `@capacitor/android`). Same codebase, native shell.
- Generate icons/splash with `@capacitor/assets` from the brand mark.
- Accounts: Apple Developer Program $99/year; Google Play one-time $25.
- Needs a privacy policy URL; expect a review cycle or two (Apple rejects ~40% on
  first submit, usually for fixable guideline issues).

## Rough costs to be fully live
- Domain `.app`: ~$12-20/year
- Cloudflare Pages hosting: $0
- Apple Developer: $99/year   |   Google Play: $25 once
- AI advisor: usage-based API tokens (cents per question at small scale)
- Backend (Worker/D1 or Supabase): free tier to start
