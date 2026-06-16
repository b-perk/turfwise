# First session in Claude Code

## Setup (one time)
1. Install Claude Code (CLI via npm, or the desktop app from claude.com/download).
   Requires a paid plan: Pro, Max, Team, Enterprise, or Console/API billing.
2. Unzip this package and `cd` into the `turfwise` folder.
3. Run `claude`, sign in via the browser when prompted.
4. Run `/init` so it reads CLAUDE.md and generates its own memory of the project.

## Suggested first prompt (copy/paste)
> Read CLAUDE.md and docs/ROADMAP.md. Then get Stage 1 working:
> 1. Run `npm install` and `npm run build`. Fix any errors until the build passes.
> 2. Start the dev server and sanity-check that the app loads, data saves and
>    reloads (it should persist in IndexedDB), and the tabs work.
> 3. Initialize a git repo and make a first commit.
> Use plan mode and show me the plan before making multi-file changes. Don't add
> any new dependencies beyond what's needed to build, and don't touch App.jsx
> behavior — only fix build/config issues.

## Good follow-up tasks (one at a time)
- "Externalize the base64 logos in App.jsx into /public files and reference them
  by URL; verify the build still works and the images still render."
- "Add a PWA: web manifest + service worker via vite-plugin-pwa, using the brand
  mark as the icon and #103B2F as the theme color. Confirm it's installable."
- "Scaffold a Cloudflare Worker that proxies the Anthropic Messages API for the
  AI advisor, keeping the API key server-side. Wire `src/storage.js`-style calls
  to it. Do NOT commit any key."

## Reminders
- Keep everything in git so changes are reversible.
- Review actions before approving; don't grant deploy or destructive access blindly.
- The API key for the AI advisor belongs in the Worker, never in the client.
