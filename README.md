# sword-x-staff-tracker

A simple static website to track your day-by-day **Sword x Staff** account progress. It also includes an event schedule, region and dungeon openings, job changes, gift codes, and to-dos. All data is stored in the browser's `localStorage`; there is no backend.

## Features

- One or more accounts, each with its own Day 1 (server open date). Every day is counted from Day 1.
- Fresh browser profiles start with a masked demo account and sample progress; existing browser data is left unchanged.
- Daily progress cards for CP, level, and Dawnium, with change markers from the previous record.
- Comparison table of all accounts by server day, with latest-stat summaries, account/metric filters, day-order controls, and sticky headers.
- Calendar and schedule list (regions, dungeons, events, seasons, job changes), editable and importable from text.
- Region currency tracking, per-account opened-area checklists, and a copy-friendly gift code list.
- Full backup and per-category backup: export/import JSON, download files, and copy as text or TSV.
- Confirmation prompts for destructive actions and imports, with undo where available.
- Indonesian and English UI, light and dark theme, and an onboarding guide.
- Works offline after the first load. It can be installed as a PWA in supporting browsers.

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
- **Any web server**: copy `index.html`, `css/`, `js/`, `icon.svg`, and `manifest.webmanifest`.

Keep the relative paths (`css/style.css`, `js/i18n.js`, `js/zone-data.js`, `js/demo-account.js`, `js/app.js`, `js/intro.js`) unchanged when you deploy.

## Usage

1. Open the **Akun** (Accounts) tab and set the account name, Day 1 (server open date), and job path.
2. On the **Semua akun** or **Progres** tab, tap ✎ to fill in CP, level, and Dawnium for today.
3. Use **Kalender** and **Jadwal** to view or edit events. Import from text uses one line per schedule: `day | type | name | note | tier=CP | level | until day | repeat | stop`.
4. Use **Area Dibuka** to track opened zones per account. Filter by status, region, access type, or search, then check or uncheck all currently shown areas. Use **Gift Code** to keep a list of redeem codes that you can copy in one tap.
5. Use **Pengaturan** (Settings) to back up or restore data.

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
