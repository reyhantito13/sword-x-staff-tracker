Interaksi ETA dan button2 lain di All account masih bermasalah, dimana saat checklist daily, si ETA ikut terbuka menunya.

## 2026-12-23 - Pemisahan CSS

### Pemetaan file

- `index.html` — shell HTML bersama: header, navigasi, account selector, `#view`, dan pemuatan CSS/JS. Jangan menaruh CSS atau JS khusus halaman di sini.
- `css/base.css` — **fungsi:** design tokens, tema light/dark, reset, layout utama, shell/header/sidebar, navigasi, dan komponen paling global.
- `css/opened-areas.css` — **fungsi:** style khusus Opened Areas/zone: zone progress, filter, region progress, zone list/row/check/meta.
- `css/shared.css` — **fungsi:** komponen lintas halaman: form, card/box, button, input, tag, stats, grid, dan shared table layout.
- `css/schedule-all.css` — **fungsi:** style Schedule/All accounts serta shared table schedule yang dipakai bersama.
- `css/accounts-settings.css` — **fungsi:** style Accounts Backup dan Settings, termasuk backup/summary/table controls.
- `css/progress.css` — **fungsi:** style khusus Progress: summary, trend, toolbar, table/cards, season headers, dan upcoming events.
- `css/xp.css` — **fungsi:** style khusus XP Counter: layout input/results/upcoming targets.
- `css/calendar.css` — **fungsi:** style khusus Calendar: summary, toolbar/filter, month/agenda, dan sheet/detail.
- `css/shared-tail.css` — **fungsi:** rule shared/modal/panduan/komponen akhir yang harus dimuat setelah page-area agar urutan cascade tetap sama.

### Urutan pemuatan

Urutan link CSS di `index.html` dipertahankan:
`base.css -> opened-areas.css -> shared.css -> schedule-all.css -> accounts-settings.css -> progress.css -> xp.css -> calendar.css -> shared-tail.css`.

### Titik perubahan

- Warna, tema, shell/sidebar/header: mulai dari `css/base.css`.
- Opened Areas: ubah `css/opened-areas.css`.
- Komponen lintas halaman: cek `css/shared.css`, lalu `css/shared-tail.css`.
- Schedule/All accounts/shared table: ubah `css/schedule-all.css`.
- Accounts Backup/Settings: ubah `css/accounts-settings.css`.
- Progress/upcoming events: ubah `css/progress.css`; jangan mengandalkan rule XP atau Calendar.
- XP Counter: ubah `css/xp.css`.
- Calendar: ubah `css/calendar.css`.

## 2026-12-23 - Pemisahan JavaScript shared

- `js/common.js` — **fungsi:** utilitas bersama (`uid`, tanggal hari server, formatting, escape/parse angka, pencarian akun), tema, dan reset time.
- `js/storage.js` — **fungsi:** load/save state awal, default account, migrasi, backup object, dan merge import; key penyimpanan tetap `sxs-v2` dan data lama tetap dibaca.
- `js/i18n.js` — **fungsi:** bahasa bersama; `TX` dan toggle EN/ID dipakai semua halaman.
- `js/app.js` — **fungsi:** implementasi halaman yang belum dipindahkan dan navigasi/inisialisasi utama.
- `js/pages/all.js` — **fungsi:** implementasi halaman All accounts (`vAll`), dipisahkan dari `app.js` dan dimuat sebelum `app.js`.
- `js/pages/progress.js` — **fungsi:** implementasi halaman Progress (`vProg`, trend, table/cards, season groups) dipisahkan dari `app.js` dan dimuat sebelum `app.js`.
- `js/pages/xp-counter.js` — **fungsi:** implementasi XP Counter (`xpMaxLevel`, estimasi level/XP, upcoming targets, summary, dan `vXp`) dipisahkan dari `app.js`.
- `js/pages/calendar.js` — **fungsi:** implementasi Calendar (`CAL`, month/agenda, filter, dan `vCal`) dipisahkan dari `app.js`.
- `js/pages/opened-areas.js` — **fungsi:** implementasi halaman Opened Areas (`vTodo`) dipisahkan dari `app.js`; helper zone tetap berada di `app.js` sampai tahap helper shared dipindahkan.
- `js/pages/gift-code.js` — **fungsi:** helper dan implementasi Gift Code (`codeExpired`, `codeTag`, `codeCard`, `vCodes`) dipisahkan dari `app.js`.
- `js/pages/schedule.js` — **fungsi:** Schedule helpers/forms/list (`planFields`, `planRow`, `jobSection`, `vPlan`) dipisahkan dari `app.js`.
- `js/pages/accounts-settings.js` — **fungsi:** Accounts/Accounts Backup (`vSetup`) dan Settings (`vSet`) dipisahkan dari `app.js`; helper backup tetap pada `app.js` sampai tahap helper dipindahkan.
- `index.html` — **urutan pemuatan shared JS:** `i18n.js -> common.js -> data/demo -> storage.js -> pages/all.js -> pages/progress.js -> pages/xp-counter.js -> pages/calendar.js -> pages/opened-areas.js -> pages/gift-code.js -> pages/schedule.js -> pages/accounts-settings.js -> app.js -> sync.js -> intro.js`.