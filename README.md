# Sword x Staff Progression Tracker

A browser-based tracker for **Sword x Staff** account progression. It helps users manage multiple accounts, daily stats, XP and Primostar goals, schedules, opened areas, gift codes, and to-dos.

The site is currently available at:

**https://reyhantito13.github.io/sword-x-staff-tracker/**

It is built with plain HTML, CSS, and JavaScript. Account data is stored in the browser's `localStorage`. Deployment and cloud synchronization are planned for Cloudflare Pages/Workers; the optional Worker/D1 integration is available under `worker/`.

## Features

- Multiple accounts with individual server Day 1 dates and progression records.
- Daily CP, level, and Dawnium tracking, comparisons, and server-day schedules.
- XP and Primostar planning.
- Calendar, recurring schedules, opened-area tracking, region currency, gift codes, and to-dos.
- Indonesian and English interface, light/dark themes, and onboarding.
- JSON backup/restore, including per-category exports.

## Using the site

Open the deployed GitHub Pages link above.

1. In **Akun** (Accounts), add an account and set its name, Day 1 date, and job path.
2. Use **Semua akun** or **Progres** to record CP, level, Dawnium, and notes.
3. Use **Kalender**, **Jadwal**, **Area Dibuka**, and **Gift Code** to track game activities.
4. Use **Pengaturan** (Settings) to export or restore browser data.

Data is associated with the browser profile and site origin. Export a backup before clearing site data or changing devices/browsers.

## Development

This project has no build step.

Run locally with a static server:

```bash
python -m http.server 8000
```

Then open `http://localhost:8000`.

The application is organized into:

- `index.html` — application shell and asset load order.
- `css/` — shared and page-specific styles.
- `js/pages/` — page modules.
- `js/app.js` — central application behavior.
- `js/common.js`, `js/i18n.js`, `js/storage.js` — shared utilities, localization, and browser persistence.
- `js/*-data.js` / `data/` — bundled reference data.
- `worker/` — optional Cloudflare Worker/D1 integration for future or configured cloud features.

## Deployment

- **Current:** GitHub Pages.
- **Later:** Cloudflare Pages/Workers for static hosting and optional cloud synchronization/backend features.

GitHub Pages must preserve the existing relative asset paths. Cloudflare deployment will follow the project's existing static structure and optional `worker/` setup.

## Technical Overview

The project shows practical implementation of:

- dependency-free HTML/CSS/JavaScript application development;
- responsive UI, localization, and theme support;
- browser storage, migrations, and backup/restore flows;
- feature/page separation in a growing static application;
- server-day and game progression calculations;
- an optional Cloudflare Worker/D1 integration path.

## License

MIT. See [LICENSE](LICENSE).
