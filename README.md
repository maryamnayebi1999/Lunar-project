# LUNAR — Purple Moon 🌙

React 18 + TypeScript + Vite 5 + Express (`server.ts`), local-first (IndexedDB + `localStorage`), optional Firebase Google Account real-time cloud sync, offline-ready PWA (`public/sw.js` `lunar-v14`), and GitHub Pages ready (`base: './'`).

## Run locally
```bash
npm install
npm run dev
```
Set `GEMINI_API_KEY` in your server environment (`.env.example`) to enable full cloud AI features (Moon Assistant, Beauty AI routine builder & recommendations, AI Diet Chef, Wardrobe Stylist).

## Test & Build
```bash
npm run typecheck
npm test
npm run build
```

## Deploy to GitHub Pages
Push to `main` or `master`; `.github/workflows/deploy.yml` runs typecheck, unit tests, builds `dist/` (including `audio/`, `scenes/`, `art/`, `sw.js`, and `manifest.webmanifest`), verifies required assets, creates `.nojekyll`, and publishes `dist/` via GitHub Pages (Settings → Pages → Source: **GitHub Actions**).

### Connecting Gemini AI on GitHub Pages
GitHub Pages serves static files only (it cannot run `server.ts` or safely store `GEMINI_API_KEY`). Out of the box on GitHub Pages, LUNAR automatically switches to fast local/public-web fallbacks (local Moon Assistant planner actions, curated Iranian & international beauty routine builder & interaction checker, live Open Library / Wikipedia / iTunes / TVmaze / Kitsu / TheMealDB / Open Beauty Facts search, and local Wardrobe outfit generator).

To also enable live Gemini AI on your GitHub Pages site:
1. Deploy this repo to a Node.js host using the included `render.yaml` (Render Blueprint) or `Dockerfile` (Cloud Run / Railway / Fly.io), and set `GEMINI_API_KEY` and `ALLOWED_ORIGINS=https://<your-username>.github.io` (health check: `/api/health`).
2. In your GitHub repo → **Settings → Secrets and variables → Actions → Variables**, add `VITE_API_BASE` pointing to your hosted server URL (e.g., `https://lunar-api.example.com`).
3. Re-run the GitHub Pages workflow.

### Note for Google Sign-In on GitHub Pages
To use Google Account cloud sync on your deployed site, add your `*.github.io` hostname (and `localhost` if testing locally) under **Firebase Console → Authentication → Settings → Authorized domains**.
