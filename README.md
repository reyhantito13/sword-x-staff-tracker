# sword-x-staff-tracker

A responsive, browser-based progression tracker for **Sword x Staff**. It helps players monitor multiple accounts, daily progress, XP and Primostar goals, schedules, opened areas, gift codes, and to-dos. The app is built with plain HTML, CSS, and JavaScript, and primary account data is stored in the browser's `localStorage`.

The project is also suitable as a portfolio example: it demonstrates a dependency-free static application, responsive UI, localization, browser persistence and backup/restore flows, web app manifest metadata, and a small optional Cloudflare Worker/D1 integration.

## Features

- One or more accounts, each with its own Day 1 (server open date). Every day is counted from Day 1.
- Fresh browser profiles start with a masked demo account and sample progress; existing browser data is left unchanged.
- Daily progress cards for CP, level, and Dawnium, with change markers from the previous record.
- Comparison table of all accounts by server day, with latest-stat summaries, account/metric filters, day-order controls, and sticky headers.
- Calendar and schedule list (regions, dungeons, events, seasons, job changes), editable and importable from text.
- XP and Primostar calculations for progression planning.
- Region currency tracking, per-account opened-area checklists, and a copy-friendly gift code list.
- Full backup and per-category backup: export/import JSON, download files, and copy as text or TSV.
- Confirmation prompts for destructive actions and imports, with undo where available.
- Indonesian and English UI, light and dark theme, and an onboarding guide.
- Includes a web app manifest for install-capable browser metadata.

## Using the website

1. Open the **Akun** (Accounts) tab and set the account name, Day 1 (server open date), and job path.
2. On **Semua akun** or **Progres**, tap ✎ to fill in CP, level, and Dawnium for today.
3. Use **Kalender** and **Jadwal** to view or edit events. Import from text uses one line per schedule: `day | type | name | note | tier=CP | level | until day | repeat | stop`.
4. Use **Area Dibuka** to track opened zones per account. Filter by status, region, access type, or search, then check or uncheck all currently shown areas. Use **Gift Code** to keep a redeem code list you can copy in one tap.
5. Use **Pengaturan** (Settings) to back up or restore data.

Browser data belongs to the browser profile and origin where it was created. Export a backup before clearing site data or moving to another device/browser.

## Run locally

Open `index.html` directly in a browser, or serve the folder with any static server:

```bash
# Python 3
python -m http.server 8000
# or Node
npx serve .
```

Then open `http://localhost:8000`.

## Deploy

This project has no build step. Upload the folder (or push it to a Git repository) to any static host:

- **GitHub Pages**: Settings → Pages → deploy from branch (root).
- **Netlify / Vercel / Cloudflare Pages**: connect the repository, leave the build command empty, and set the publish directory to the project root.
- **Any web server**: copy `index.html`, `css/`, `js/`, `data/`, `icon.svg`, and `manifest.webmanifest`.

Keep the relative asset paths unchanged. The page loads the split stylesheets from `css/base.css`, `css/opened-areas.css`, `css/shared.css`, `css/schedule-all.css`, `css/accounts-settings.css`, `css/progress.css`, `css/xp.css`, `css/calendar.css`, and `css/shared-tail.css`.

Application JavaScript is loaded from `js/i18n.js`, `js/common.js`, data/helper scripts, page modules under `js/pages/`, `js/app.js`, optional `js/sync.js`, and `js/intro.js`. [index.html](index.html) is the source of truth for the load order.

## Project architecture

- `index.html` — application shell and script/stylesheet load order.
- `css/` — base/theme styles plus page-specific and shared component stylesheets.
- `js/pages/` — page modules for accounts/settings, All accounts, Progress, XP Counter, Calendar, Opened Areas, Gift Codes, and Schedule.
- `js/app.js` — shared application navigation and remaining central behavior.
- `js/common.js`, `js/i18n.js`, `js/storage.js` — shared utilities, translations/themes, and browser persistence/migration.
- `js/*-data.js` / `data/` — bundled game/zone reference data.
- `worker/` — optional Cloudflare Worker/D1 backend for public data synchronization and private account backup.

The main static app does not require a backend. The optional `worker/` integration is separate and can be configured for public schedule/code sync and offline-first private backups.

## For recruiters and reviewers

This project shows implementation work across product requirements and browser application architecture:

- plain JavaScript state/UI implementation without framework or runtime dependencies;
- responsive layouts and light/dark themes with Indonesian and English localization;
- browser storage migrations, JSON backup/restore, per-category export/import, and web app manifest metadata;
- page-level separation of a large static application into shared and feature-specific CSS/JavaScript modules;
- optional cloud synchronization with a Cloudflare Worker/D1 backend;
- practical handling of account data, server-day calculations, recurring schedules, and game progression calculations.

## Backup format

A full backup is a JSON object. Main keys:

| Key | Contents |
| --- | --- |
| `accounts` | Array of accounts: `id`, `name`, `server`, `created` (Day 1 date), `start`, `path`, `stage`, `job` |
| `log` | Daily records: `{ [accountId]: { [day]: { cp, lv, dw, note } } }` |
| `cval` | Region currency: `{ [accountId]: { [region]: number } }` |
| `todo` | Legacy array of to-dos: `id`, `acc`, `text`, `region`, `tool`, `done` |
| `zoneOpened` | Opened-area checklist keyed by account ID and zone ID |
| `codes` | Array of gift codes: `id`, `code`, `reward`, `exp`, `forced`, `red` |
| `plan` | Schedule items: `id`, `day`, `type` (`region`, `dungeon`, `event`, `season`), `name`, `note`, `end`, `every`, `until`, `tiers`, `lv` |
| `jobs` | Job change entries: `id`, `name`, `day`, `lv`, `req` |
| `tips` | Daily tips: `{ [day]: text }` |
| `v` | Data schema version |

UI state (active tab, selected account, etc.) is not included in backups. Per-category backups add a `_cat` field and contain only that category.

The **Per akun** backup category contains exactly one account and its daily progress, regional currency, opened-area checklist, and to-dos. Restoring it adds or replaces only that account; schedules, Gift Codes, and other accounts are left unchanged.

## License

MIT. See `LICENSE`.
