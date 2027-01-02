# Sword x Staff Progression Tracker - Feature Catalog

## Purpose

This document describes the application's current, implemented behavior for planning discussions with AI tools. It is an architecture and feature reference, not a promise of future behavior.

## Product summary

- A dependency-free, browser-based progression tracker for the Sword x Staff game.
- Supports multiple game accounts.
- Stores account and tracker data primarily in `localStorage` under `sxs-v2`.
- Provides Indonesian and English UI text, light/dark themes, responsive views, PWA metadata, JSON backup/restore, and optional Cloudflare sync.
- No JavaScript build step or package dependencies are used.

## Application shell

- Sidebar/tab navigation for major pages.
- Mobile navigation with toggle/backdrop behavior.
- Selected-account selector on account-specific pages.
- "All accounts" mode on Progress.
- English/Indonesian language toggle.
- Light/dark theme toggle.
- User guide/onboarding.
- Toast and undo/confirmation feedback.
- Reset-time/clock display based on the project's server/reset-time rules.
- PWA manifest and static deployment support.

## 1. All Accounts

- Daily summary cards for every account.
- Displays server Day, account name/job, CP, level, Dawnium, and completion state for the current server day.
- Quick edit for today's CP, level, Dawnium, and region currency.
- Effective-value fallback from prior records.
- Day gain comparisons.
- Full/minimal account views.
- "Today", "Upcoming", and running/multi-day schedule items.
- Daily checklist per account:
  - Built-in and custom tasks.
  - Per-account completion state.
  - Reset date handling.
  - Optional task time/countdown/live status.
  - Task add/remove/edit mode.
- Stamina/Grand Treasure Hunt guidance where applicable.
- Upcoming breakpoint estimates (full view): next dungeon, job, and rank, based on XP Counter state.
- Backup reminder for stale or missing backups.

## 2. Progress

- Account-specific or all-account progression view.
- Daily CP, level, and Dawnium data entry.
- Effective and latest-value lookups.
- Day gains and comparisons.
- Progress trends for CP, level, and Dawnium.
- Season filtering for trends.
- Season overview and season-start/final information.
- Base Level and Base CP/CP Permanent per account and season.
- Permanent and seasonal CP progression calculations.
- Upcoming events and nearest moments.
- Table/card views and account comparison options.
- Future-day visibility controls.
- Progression/season recaps using expandable accordion-style sections.

## 3. XP Counter

- Current level and target level.
- XP bar percentage or exact XP input.
- Optional next-level XP override.
- Bed XP per hour.
- Normal XP and Season XP calculations.
- Estimated elapsed XP and estimated actual current level.
- Time estimates for next level and target level.
- Estimated arrival date/time.
- Season caps and season maximum levels.
- Character Points synchronization.
- XP save/update timestamp for elapsed-time estimates.
- Legacy XP data handling.
- Upcoming target categories:
  - Dungeon
  - Job
  - Rank Ascension
  - Opened Area
- Category filtering and remaining XP/time estimates.
- Current level syncs from today's recorded level; breakpoint estimates used by All Accounts.

## 4. Calendar

- Month and agenda views.
- Month navigation and "today" navigation.
- Server-day to calendar-date mapping.
- Season, dungeon, region, job, event, and Guild Clash filters.
- Active season summary.
- Upcoming moments for seasons, schedules, and jobs.
- Per-day detail sheet/panel.
- Per-day CP, level, Dawnium, and notes.
- Guild Clash schedule/filter integration.
- Daily schedule item rendering.

## 5. Opened Areas

- Per-account opened-area tracking.
- Region/type/element gate filters.
- Search for area name, requirement, or reward.
- Open/closed and reward-state filtering.
- Zone/region progress totals.
- Mark visible areas opened or unopened.
- Region, currency, and reward summaries.
- Unlock/level/rank requirement awareness.
- Account-specific opened-area persistence.

## 6. Gift Code

- Gift-code list.
- Code, reward, and expiration fields.
- Active/expired/no-expiration status.
- Forced-expired/marked-expired handling.
- Add/edit/delete codes.
- Copy code/reward actions.
- Filter/status presentation.
- Public-code synchronization when configured.

## 7. Schedule

- Schedule items for regions, dungeons, events, and seasons.
- Start day and optional end day.
- Recurring schedules with interval and stop day.
- Level requirements.
- Dungeon CP tier requirements.
- Notes/tips.
- Job-change schedules.
- Public schedule and tip data.
- Schedule import/export text flows.
- Editable schedule tables and backup categories.
- Guild Clash weekly reminder configuration:
  - Monday, Wednesday, and Friday.
  - Configured WIB time range.
  - Attempt guidance and enemy/Contribution Point tips.
  - Calendar and Schedule presentation.

## 8. Accounts and Accounts Backup

- Add, edit, and delete accounts.
- Account name/server.
- Day 1 server date.
- Recorded-start date.
- Job path, current stage/job, level, CP, and Dawnium.
- Backup all accounts or selected-account backup.
- Restore backup.
- Full JSON backup/restore.
- Raw JSON text view/copy/load.
- Category backup/restore.
- Backup categories include accounts, daily progression, currency, to-do, schedules, jobs, tips, codes, zones/opened areas, and other stored application categories as implemented.
- Editable backup tables for supported categories.
- Backup reminders and backup timestamps.
- Per-category import that preserves unrelated categories.
- Legacy data and older backup migration/import support.
- Safe import sanitization for identifiers and HTML-sensitive values.

## 9. Settings

- Stamina GTH strategy display toggle.
- Language and theme controls.
- Full/category backup UI.
- Optional Cloudflare sync settings (where enabled):
  - Worker API URL.
  - Sync ID and PIN.
  - Public schedule/code synchronization.
  - Private account backup upload/download.
  - Offline-first dirty-change handling.
  - Conflict and pending-change states.

## 10. Season and Primostar Planning

- Primostar/Season Score projection.
- Level-based season score.
- Bed/cart/bag/daily-buy inputs.
- Remaining season days.
- Projected final score and Primostar count.
- Target Primostar tracking.
- XP bar percentage reuse from XP Counter.

## 11. Cross-cutting features

- Shared 06:00 WIB reset-day logic.
- Server-day calculations based on account and server dates.
- Data migrations from older schema/storage values.
- Demo account and bundled reference data.
- Zone database and region data.
- XP table/data and Primostar reference data.
- Responsive CSS, touch targets, and mobile layouts.
- Accessibility-oriented labels for important controls.
- Local backup before destructive or replacing import operations where implemented.

## Data model (conceptual)

The application state is a shared JavaScript object rather than a formal relational model. Important conceptual areas include:

- `accounts`: account identity, server dates, job state.
- `log`: per-account, per-server-day CP/level/Dawnium/notes.
- `cval`: account region-currency values.
- `zoneOpened`: per-account opened-zone flags.
- `plan`: schedules, seasons, regions, dungeons, and events.
- `jobs`: job-change records.
- `codes`: gift code records and statuses.
- `xp`: per-account XP Counter state.
- `dailyTasks` / `dailyDone`: custom checklist and daily completion state.
- `seasonStarts`: base season values.
- `guildClash`: weekly reminder configuration.
- `todo`: open-area task/to-do records.
- public sync metadata and local sync configuration.

Exact keys and legacy aliases are defined in `js/storage.js`, backup/import code, and migration logic.

## Architecture

- `index.html`: application shell and script/style load order.
- `css/`: shared and page-specific styles.
- `js/app.js`: central shell behavior and shared functions.
- `js/common.js`: shared date/time/formatting/helpers.
- `js/i18n.js`: localization.
- `js/storage.js`: default state, migrations, persistence, backup and import helpers.
- `js/pages/*.js`: page-specific render and behavior modules.
- `js/*-data.js` and `data/`: bundled reference data.
- `js/sync.js`: optional public/private Cloudflare sync client.
- `worker/`: optional Cloudflare Worker/D1 backend.

Scripts are loaded as normal `<script src>` files in a deliberate order; there is no module bundler or dependency system.

## Known implementation characteristics

These points are useful for future efficiency discussions:

- State is global and most page modules operate on shared mutable `S`.
- Rendering is string-template/innerHTML based.
- Persistence is browser `localStorage`.
- Event handling is centralized or delegated in multiple legacy/shared functions.
- Multiple similarly named ETA/calculation implementations may coexist across app and XP page modules.
- Reference data and backup logic are large and partly centralized in `app.js`.
- Features are organized by page but have shared cross-page dependencies.
- Older storage schema and backup compatibility remain important and constrain data-key changes.
- The optional sync implementation and UI availability should be verified together before planning sync improvements.

## Constraints for future planning

- Preserve existing `sxs-v2` data and legacy backup compatibility unless migration is explicitly planned.
- Do not assume future-dated logs contain filled game data.
- Base Level and Base CP are account-and-season start values, not inferred from arbitrary historical records.
- Day rollover follows 06:00 WIB.
- Keep EN/ID text parity for user-facing changes.
- Preserve static/GitHub Pages relative paths.
- Avoid dependencies/build tooling unless the project intentionally changes architecture.
- Account currency and cloud/private data should remain separated from public reference data.

## Discussion prompts for AI-assisted planning

Use this catalog with questions such as:

- Which features have overlapping or duplicated logic?
- Which calculations should be extracted into shared, testable functions?
- Which pages have the highest maintenance or rendering cost?
- What can be modularized without breaking script load order or legacy state?
- Which workflows are inefficient or confusing for users?
- Which next features naturally share existing account, schedule, or XP data?
- How should cloud sync, conflict handling, and offline behavior be improved?
- What migration and backward-compatibility strategy is needed before changing the state schema?
