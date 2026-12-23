# Proyek: Sword x Staff Progression
Web tracker progres game dengan HTML, CSS, dan JavaScript biasa.
Data disimpan di penyimpanan browser.

## Struktur
Struktur saat ini:
- css/base.css: warna, layout, komponen bersama
- css/opened-areas.css: style Opened Areas
- css/shared.css/shared-tail.css: komponen bersama dan rule akhir
- css/schedule-all.css: Schedule dan All accounts
- css/accounts-settings.css: Accounts Backup dan Settings
- css/progress.css: Progress
- css/xp.css: XP Counter
- css/calendar.css: Calendar
- js/storage.js: baca, simpan, migrasi data
- js/common.js: utilitas bersama, tema, waktu reset
- js/pages/all.js: All accounts
- js/pages/progress.js: Progress
- js/pages/xp-counter.js: XP Counter
- js/pages/calendar.js: Calendar
- js/pages/opened-areas.js: Opened Areas
- js/pages/gift-code.js: Gift Code
- js/pages/schedule.js: Schedule
- js/pages/accounts-settings.js: Accounts Backup dan Settings
- js/app.js: navigasi dan inisialisasi

## Cara kerja
- Kerjakan hanya bagian yang diminta; jangan menulis ulang seluruh file.
- Kode khusus halaman masuk ke file halaman itu; yang dipakai bersama masuk ke file bersama.
- Gunakan <script src> biasa, bukan ES module.
- Jangan menambah dependency.
- Jika kebutuhan tidak jelas, tanyakan.
- Jangan menjalankan test atau membuat file uji kecuali diminta.
- Di akhir setiap tugas atau tahap, tulis commit message bahasa Inggris berformat "type(scope): ringkasan" (feat, fix, refactor, style, chore). Jangan commit sendiri.
- Ringkas hasil maksimal 3 baris, di luar commit message.

## Data
- Jangan mengubah struktur data atau key penyimpanan tanpa diminta.
- Data lama dan file backup lama harus tetap terbaca.
- Jangan mengarang data game.
- Base Level dan base CP hanya dari isian "Base Level & CP at season start", per akun per season.
- Hari mendatang tidak boleh tampak sebagai data terisi.
- Field baru harus ikut ekspor dan impor di Accounts Backup.

## UI
- Pakai ulang class dan struktur komponen yang sudah ada.
- Accordion mengikuti gaya "Season recap" (<details>/<summary>, marker di kiri).
- Jangan menghapus CSS sebelum mencari pemakaiannya di HTML dan JavaScript.
- Setiap class baru harus punya style, termasuk tombol.
- Jarak 8/12/16px, lebar konten maksimal 1200px.
- Jangan menampilkan informasi yang sama dua kali.
- Warna memakai CSS variables; terbaca di dark dan light theme (WCAG AA).
- Teks minimal 13px dan mengikuti toggle EN/ID.
- Tanpa scroll horizontal di 360px; area sentuh minimal 44px.

## Waktu
- Pergantian hari mengikuti reset 06:00 WIB.

## Dokumentasi
- Jangan menulis ulang catatan proyek; cukup tambahkan atau ubah catatan yang ada di bagian yang sesuai di project-notes.md.
- Setiap perubahan kode harus disertai catatan di project-notes.md, termasuk bug yang diperbaiki, fitur baru, dan refactor.
- Gunakan format penanggalan agar mudah dicari: YYYY-MM-DD. Gunakan bahasa Inggris untuk catatan kode, bahasa Indonesia untuk catatan proyek.