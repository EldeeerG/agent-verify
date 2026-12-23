---
name: agent-verify
description: Pakai setiap kali menyelidiki keluhan atau laporan bug pengguna tentang aplikasi yang punya tampilan
  atau CLI (cari penyebab, reproduksi, tunjukkan bukti), dan setiap kali harus membuktikan perubahan benar-benar jalan.
  Pakai sebelum menebak dari kode. Skill ini menjalankan aplikasinya sungguhan (browser headless lewat CDP, Electron,
  desktop, CLI), tanpa DOM tiruan, dan menyimpan bukti (screenshot, log, nilai DOM, output) di project. Juga membangun
  dan merawat docs/feature-map.md (dari sebutan pengguna ke kode dan langkah UI) dan skill verify-<project>, termasuk
  setelah task yang menambah atau mengubah fitur.
---

# agent-verify

Tujuannya: agen membuktikan sendiri, bukan meminta user membuka aplikasi dan menyalin screenshot. Dua alat per project
yang membuatnya mungkin:

- `docs/feature-map.md`: setiap fitur dengan sebutan user, penanda visual, lokasi kode, langkah mencapainya, dan cara
  mengamatinya. Format: `reference/feature-map.md`.
- `.claude/skills/verify-<project>/SKILL.md` dan skrip di `tools/`: cara menyalakan aplikasi, mengendalikannya, membaca
  keadaannya, dan mematikannya. Format: `reference/verification-skill.md`. Skrip CDP untuk disalin ke `tools/`:
  `reference/cdp.mjs`.

Semua path `reference/` relatif terhadap folder skill ini (`~/.claude/skills/agent-verify/`).

## Mulai

1. Tentukan root project: folder terdekat di atas kode aplikasi yang punya README, `package.json`, `pyproject.toml`,
   atau `.git`. Kalau tidak ada, root project adalah folder yang berisi kode aplikasinya (entry HTML, `main`, skrip
   CLI). Folder tanpa README atau struktur standar tetap project; alatnya tetap dibuat di situ.
2. Baca README project, atau satu file kodenya kalau tidak ada README. Claude Code baru memuat skill bersarang
   `verify-<project>` setelah satu file project dibaca.
3. Cek apa yang sudah ada: `docs/feature-map.md`, `.claude/skills/verify-*/SKILL.md`, `tools/cdp.mjs`.
4. Pilih alur:
   - ada laporan atau perubahan yang harus dibuktikan, kedua alat ada: **Memakai**;
   - salah satu alat belum ada: **Membangun** dulu, lalu **Memakai**. Ini berlaku juga kalau permintaannya hanya
     menyelidiki dan belum meminta perbaikan: feature map, skill verifikasi, dan `tools/cdp.mjs` adalah hasil
     penyelidikan, bukan perubahan kode aplikasi;
   - task baru saja menambah, mengubah, atau menghapus fitur, atau peta terbukti salah: **Merawat**.

Menulis file di project mengikuti aturan project dan workspace itu (plan, task, gerbang izin). Kalau aturan itu
menahan penulisan, laporkan apa yang mau ditulis dan berhenti di situ.

## Membangun

1. Susun feature map mengikuti "Cara menyusun" di `reference/feature-map.md`. Setiap langkah Capai harus sudah
   dijalankan di aplikasi yang hidup sebelum ditulis.
2. Tulis skill verifikasi project mengikuti kerangka di `reference/verification-skill.md`, bagian jenis aplikasi yang
   cocok. Untuk aplikasi yang bisa dikendalikan lewat CDP, salin `reference/cdp.mjs` ke `tools/cdp.mjs` di project
   sebelum dipakai, lalu panggil `node tools/cdp.mjs` dari root project. Jangan memanggil salinan di folder skill ini:
   skill verifikasi project harus tetap jalan tanpa skill global.
3. Pastikan `data/` ada di `.gitignore` project; bukti masuk `data/verifikasi/`.
4. Jalankan skill verifikasi sekali untuk setiap fitur di peta: nyalakan, capai, amati, matikan.
5. Laporkan file yang dibuat dan fitur yang sudah dicoba.

## Memakai

1. Petakan laporan ke fitur: kata di laporan ke Sebutan, isi screenshot ke Penanda visual. Kalau cocok ke lebih dari
   satu fitur, reproduksi semuanya.
2. Ikuti skill `verify-<project>`: nyalakan aplikasi, ikuti Capai, lakukan aksi yang dilaporkan, baca Amati. Coba
   setiap jalan masuk yang tercatat (klik dan shortcut).
3. Simpan bukti di `data/verifikasi/<YYYY-MM-DD>-<topik>/`. Buka screenshot yang diambil dan pastikan ia memperlihatkan
   yang diklaim.
4. Cari penyebab di kode yang menangani fitur itu (isian Kode di peta). Baca file itu sebelum menyebut penyebab.
5. Laporkan per laporan: fitur, langkah reproduksi, bukti, penyebab dengan file dan baris. Aturan lengkapnya di bagian
   "Aturan laporan" `reference/verification-skill.md`. Kalau alur Membangun baru dijalankan, sebutkan juga file alat
   yang dibuat.
6. Matikan aplikasi, server, dan browser yang dinyalakan di sesi ini, dan hanya itu. Catat PID saat menyalakan, atau
   cari PID pemilik port yang dipakai, lalu matikan PID itu. Jangan pernah mematikan proses berdasarkan nama program
   (`taskkill /IM`, `Stop-Process -Name`, `pkill`, `killall`): itu ikut mematikan program user yang sedang jalan.
   Kalau PID tidak bisa ditemukan, laporkan dan biarkan prosesnya jalan.

Untuk membuktikan perubahan sendiri, langkahnya sama: capai fitur yang diubah, lakukan aksinya, simpan bukti, dan
sebutkan bukti itu saat menyatakan selesai. Kalau yang berubah tampilan layar yang punya satu konten utama, ukur juga
dengan `guard ui` (bagian "Ukur tampilan" di `reference/verification-skill.md`); layar tanpa fokus tunggal, seperti
daftar dan pengaturan, dilewati.

## Merawat

1. Jalankan "Cara merawat" di `reference/feature-map.md`.
2. Jalankan skill verifikasi project sekali untuk fitur yang berubah. Kalau perintah Jalankan, port, atau Tutup sudah
   tidak berlaku, perbaiki skill verifikasinya.
3. Laporkan dalam satu atau dua kalimat apa yang berubah di peta dan di skill verifikasi.
