# Format skill verifikasi project

Skill verifikasi project memberi agen cara menjalankan aplikasi itu sendiri, mencapai fitur, melakukan aksi, lalu
membuktikan hasilnya tanpa bantuan user. Tanpa skill ini, user yang menjalankan aplikasi, mengambil screenshot, dan
menyalin error ke chat. User jadi bottleneck, dan agen menebak.

## Letak

- Skill: `<project>/.claude/skills/verify-<project>/SKILL.md`. Claude Code memuatnya begitu agen membaca satu file di
  project itu, termasuk saat sesi dibuka dari folder induk. Jadi baca README project dulu, baru cari skill ini.
- Skrip: `<project>/tools/`. Untuk aplikasi yang dikendalikan lewat CDP, salin `cdp.mjs` dari folder `reference/` skill
  agent-verify ke `<project>/tools/cdp.mjs`. Skrip itu tanpa dependensi (Node 22 ke atas).
- Bukti: `<project>/data/verifikasi/<YYYY-MM-DD>-<topik>/`. Pastikan `data/` ada di `.gitignore` project.

## Isi SKILL.md project

```markdown
---
name: verify-<project>
description: Jalankan <aplikasi> sendiri, capai fiturnya lewat docs/feature-map.md, dan kumpulkan bukti (screenshot,
  log, DOM, output). Pakai untuk membuktikan perubahan jalan atau mereproduksi laporan bug di <project>.
---

# Verifikasi <project>

## Siapkan
<yang harus ada sebelum jalan: dependensi, build, data contoh, variabel lingkungan; dengan perintah persis>

## Jalankan
<perintah untuk menyalakan aplikasi di latar, port yang dipakai, dan tanda siap yang bisa dicek dengan perintah>

## Capai fitur
Langkah per fitur ada di docs/feature-map.md, bagian Capai. <perintah dasar cdp.mjs atau CLI yang dipakai>

## Amati
<cara membaca keadaan: eval DOM, logs, screenshot, output CLI, file yang ditulis, alat ukur project>

## Tutup
<perintah mematikan aplikasi, server, dan browser per PID atau per pemilik port, lalu cek port bebas lagi; tidak pernah
per nama program>

## Bukti dan laporan
Bukti ke data/verifikasi/<YYYY-MM-DD>-<topik>/. Aturan laporan: lihat bagian "Aturan laporan" di bawah.
```

Setiap bagian berisi perintah yang bisa disalin dan dijalankan, bukan uraian. Bagian yang tidak berlaku (misalnya
Siapkan untuk HTML statis) ditulis satu baris "tidak ada", supaya agen tahu itu disengaja.

## Per jenis aplikasi

### Web statis atau dev server

- Jalankan server di latar: `python -m http.server <port> --bind 127.0.0.1` untuk file statis, atau perintah dev
  project (`npm run dev`). Tanda siap: `curl -s -o /dev/null -w "%{http_code}" http://127.0.0.1:<port>/` mengembalikan
  `200`.
- Browser: `node tools/cdp.mjs launch http://127.0.0.1:<port>/`. Chrome headless dengan profil sementara, jadi
  `localStorage` dan cookie bersih setiap launch.
- Aksi: `click "<selector>"` dan `key <tombol>` mengirim input sungguhan lewat CDP. Pakai keduanya, bukan
  `element.click()` di `eval`: bug di handler event tidak terlihat kalau handler dilewati.
- Amati: `eval "<js>"` untuk DOM dan state, `logs` untuk konsol dan error tak tertangkap, `shot <file.png>`.
- Tutup server per pemilik port, bukan per nama program, karena `python.exe` atau `node.exe` lain milik user bisa
  sedang jalan:
  - Windows (PowerShell): `Get-NetTCPConnection -LocalPort <port> -State Listen | ForEach-Object { Stop-Process -Id $_.OwningProcess }`.
  - Unix: `kill <pid>`, dengan PID dari `$!` saat server dinyalakan.
  - Di Git Bash, `$!` adalah PID versi MSYS, bukan PID proses Windows, jadi `kill $!` bisa tidak mematikan Python
    native. Pakai cara Windows di atas.
- Browser pane Claude, kalau ada di sesi, boleh dipakai untuk melihat-lihat, tapi langkah verifikasi ditulis dengan
  `cdp.mjs` supaya bisa diulang di sesi tanpa browser pane.

### Electron

- Jalankan dengan port debug: `npx electron . --remote-debugging-port=9223`, atau lewat skrip start project dengan
  argumen yang sama. Tanda siap: `curl -s http://127.0.0.1:9223/json` berisi halaman renderer.
- Lewati `launch`. Pakai `CDP_PORT=9223` dan, kalau ada lebih dari satu jendela, `CDP_TARGET=<potongan url>`.
- Log proses main keluar di stdout aplikasi; arahkan ke file bukti saat menjalankan. Log renderer lewat `eval` yang
  membaca state, karena `logs` hanya untuk browser dari `launch`.

### Aplikasi desktop dengan WebView2 atau CEF

- Port debug dibuka lewat variabel lingkungan sebelum aplikasi dijalankan, misalnya
  `WEBVIEW2_ADDITIONAL_BROWSER_ARGUMENTS=--remote-debugging-port=9222` untuk WebView2.
- Biasanya ada beberapa halaman (jendela utama, mini player, panel); pilih dengan `CDP_TARGET`.
- Kalau project sudah punya skrip kendali sendiri, pakai itu dan rujuk dari skill. Jangan dibuat dua.

### CLI

- Jalankan dengan input tetap dari file contoh, simpan stdout, stderr, dan kode keluar ke folder bukti:
  `<perintah> < input.txt > out.txt 2> err.txt; echo $? > exit.txt`.
- Amati: bandingkan dengan output yang diharapkan (`diff`), cari pesan error, cek file yang ditulis.

## Ukur tampilan

Setelah perubahan UI di layar yang punya satu konten utama (cover, gambar, grafik, teks bacaan, tombol utama), ukur
screenshotnya dengan `guard ui` dari agent-guardrails. Lewati layar tanpa fokus tunggal, seperti daftar dan pengaturan.
Kalau agent-guardrails tidak ada di mesin ini, sebutkan di laporan bahwa ukuran ini dilewati.

1. Ambil screenshot: `node tools/cdp.mjs shot <bukti>/layar.png`.
2. Ambil kotak fokus dari selector konten utama di feature map, dalam piksel screenshot (sudah dikali
   `devicePixelRatio`; elemennya harus utuh di dalam layar):

   ```
   node tools/cdp.mjs eval "(() => { const r = document.querySelector('<selector>').getBoundingClientRect(); return [r.x, r.y, r.width, r.height].map(n => Math.round(n * devicePixelRatio)).join() })()"
   ```

3. Jalankan, dengan `<x,y,w,h>` dari langkah 2 tanpa tanda kutip:

   ```
   uv run --project ~/Coding-Ceria/Project/Project/agent-guardrails guard ui <bukti>/layar.png --fokus <x,y,w,h>
   ```

Sertakan keluarannya di laporan. `FAIL` adalah temuan tampilan: perbaiki kalau berasal dari perubahanmu, selain itu
laporkan saja.

## Aturan laporan

- Klaim "sudah jalan" menyertakan path bukti, dan bukti itu memang memperlihatkan perilakunya (nilai DOM, potongan
  log, screenshot yang dibuka dan dilihat). Bukti yang hanya ada tapi tidak diperiksa tidak dihitung.
- Klaim penyebab menyebut file dan baris yang sudah dibaca, dan bukti reproduksi yang cocok dengan penjelasan itu.
  "Kemungkinan karena X" tanpa membaca X bukan temuan.
- Kalau ada langkah yang gagal (aplikasi tidak menyala, selector tidak ketemu), laporkan langkah itu dan pesan
  errornya. Jangan menebak hasil langkah yang tidak jalan.
- Kalau feature map salah atau kurang, sebutkan dan perbaiki lewat alur merawat.

## Contoh

Skill untuk aplikasi fiktif "Putar" (pemutar musik Electron, lihat contoh di `feature-map.md`).

```markdown
---
name: verify-putar
description: Jalankan Putar sendiri, capai fiturnya lewat docs/feature-map.md, dan kumpulkan bukti (screenshot, log,
  DOM). Pakai untuk membuktikan perubahan jalan atau mereproduksi laporan bug di putar.
---

# Verifikasi putar

## Siapkan
1. `npm ci` jika `node_modules/` belum ada.
2. Pustaka contoh: `PUTAR_LIBRARY=tests/fixtures/library` (tiga lagu, satu dengan lirik: `t-sample-1`).

## Jalankan
`PUTAR_LIBRARY=tests/fixtures/library npx electron . --remote-debugging-port=9223 > data/verifikasi/main.log 2>&1 &`
Siap jika `curl -s http://127.0.0.1:9223/json` berisi url `index.html`.

## Capai fitur
Langkah per fitur di docs/feature-map.md. Perintah dasar: `CDP_PORT=9223 CDP_TARGET=index.html node tools/cdp.mjs
click|key|eval|shot ...`

## Amati
- DOM dan state: `eval`.
- Log proses main: `data/verifikasi/main.log`.
- Pustaka: `~/.putar/library.json`.

## Tutup
`node tools/cdp.mjs close`, lalu pastikan port 9223 bebas: `curl -s http://127.0.0.1:9223/json` gagal tersambung.

## Bukti dan laporan
Bukti ke data/verifikasi/<YYYY-MM-DD>-<topik>/.
```

Contoh laporan dari skill itu, untuk keluhan "lirik nggak jalan":

> Direproduksi. Setelah memutar `t-sample-1` dan membuka panel lirik (`L`), `[data-line][aria-current="true"]` tetap
> di baris 0 selama 20 detik, sementara posisi lagu maju ke 0:20 (`data/verifikasi/2026-03-03-lirik/state.json`).
> Penyebab: `src/renderer/lyrics/LyricsPanel.tsx:48`, `useActiveLine` membandingkan waktu dalam detik dengan cap waktu
> lirik dalam milidetik, jadi baris berikutnya tidak pernah tercapai. Screenshot:
> `data/verifikasi/2026-03-03-lirik/lirik-0-20.png`.
