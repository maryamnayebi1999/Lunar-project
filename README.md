# LUNAR — Purple Moon 🌙
React + TypeScript + Vite, local-first (localStorage), PWA, GitHub Pages ready (`base: './'`).

## Run
npm install && npm run dev

## Deploy
Push to `main`; `.github/workflows/deploy.yml` builds and publishes `dist` (Settings → Pages → Source: GitHub Actions).

## Features
Interactive room (`public/room.jpg`) with zoom + object hotspots per zone; Library, Workspace (timer, Moon Focus World link), Study (Jalali calendar, planner, journal, notes), Beauty, Rest & Cycle, Sticker Studio (drag, resize, rotate, layers, duplicate, favorites, upload), Moon Companion (rule-based, approval before changes), Morning/Evening, reminders, JSON backup/restore, fa/en for navigation + settings, themes.

## Known limitations
- Not run through `tsc`/`vite build` or device-tested by the author: fix any compile errors first.
- Hotspot coordinates are estimates for the supplied room image.
- Notifications work only while the app is open; background push needs a server.
- fa/en covers navigation and settings only; section content is Persian.
- Cycle predictions are estimates, not medical advice.
