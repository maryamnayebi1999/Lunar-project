# LUNAR — Purple Moon 🌙

React 18 + TypeScript + Vite 5 + Express (`server.ts`), local-first (IndexedDB + `localStorage`), optional Firebase Google Account real-time cloud sync, offline-ready PWA (`public/sw.js` `lunar-v12`), and GitHub Pages ready (`base: './'`).

## Run locally
```bash
npm install
npm run dev
```
Set `GEMINI_API_KEY` in your server environment (`.env.example`) to enable AI features (Moon Assistant, Beauty AI routine builder & recommendations, AI Diet Chef, Wardrobe Stylist).

## Test & Build
```bash
npm run typecheck
npm test
npm run build
```

## Deploy to GitHub Pages
Push to `main` or `master`; `.github/workflows/deploy.yml` runs typecheck, unit tests, builds `dist/` (including `audio/`, `scenes/`, `art/`, `sw.js`, and `manifest.webmanifest`), verifies required assets, creates `.nojekyll`, and publishes `dist/` via GitHub Pages (Settings → Pages → Source: **GitHub Actions**).

### Note for Google Sign-In on GitHub Pages
To use Google Account cloud sync on your deployed site, add your `*.github.io` hostname (and `localhost` if testing locally) under **Firebase Console → Authentication → Settings → Authorized domains**.
