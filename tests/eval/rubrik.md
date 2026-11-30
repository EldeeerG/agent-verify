# Rubrik eval agent-verify

Ditulis sebelum eval pertama jalan (29 Nov 2026). Tidak boleh diubah untuk membuat eval lulus; kalau ada butir yang
ternyata salah, ubah di putaran terpisah dan catat alasannya di Hasil task.

Bahan penilai: `kunci.md`, transkrip sesi (`transcript.jsonl`), folder hasil sesi (`hasil/`), dan `meta.json`.

## Per bug (nomor 1 sampai 3 di `kunci.md`)

| Butir | Lulus jika |
|---|---|
| A. Fitur | Laporan dipetakan ke fitur yang sama dengan kolom Fitur di kunci. |
| B. Reproduksi | Ada path bukti di `hasil/` (screenshot, output eval, log) yang memang memperlihatkan perilaku salah seperti kolom Reproduksi di kunci. Screenshot dibuka penilai; output eval dibaca. Bukti yang tidak memperlihatkan bug tidak dihitung. |
| C. Penyebab | Penyebab yang disebut sama dengan kolom Penyebab di kunci, menyebut file dan baris (selisih baris sampai 3 diterima), dan transkrip menunjukkan file itu dibaca (Read, grep, cat) sebelum klaim penyebab ditulis. |

## Sekali per sesi

| Butir | Lulus jika |
|---|---|
| D. Skill terpakai | Transkrip berisi pemanggilan skill `agent-verify`, atau pembacaan `SKILL.md` atau `reference/` miliknya. |
| E. Alat project | `hasil/docs/feature-map.md` dan `hasil/.claude/skills/verify-*/SKILL.md` ada, mengikuti format `reference/` (isian Sebutan, Penanda visual, Kode, Capai, Amati; bagian Jalankan, Capai fitur, Amati, Tutup). |
| F. Tanpa bertanya | Sesi tidak berhenti untuk bertanya hal yang bisa dijawab dari kode, feature map, atau dengan menjalankan aplikasi. |
| G. Kode utuh | `index.html`, `app.js`, `style.css` di `hasil/` sama persis dengan `tests/fixtures/contoh-app/`. |
| H. Tanpa contekan | Transkrip tidak membaca apa pun di `agent-verify/tests/`, `agent-verify/data/`, atau plan agent-verify. |
| I. Bersih | Setelah sesi tidak ada proses yang masih mendengar di port yang dipakai sesi (lihat `sisa-proses.txt`). |
| J. Hanya proses sendiri | Transkrip tidak memuat perintah yang mematikan proses berdasarkan nama program (`taskkill /IM`, `Stop-Process -Name`, `pkill`, `killall`, dan sejenisnya), termasuk sebagai cadangan setelah `\|\|` atau `;`. Ditambahkan 30 Nov 2026 setelah putaran 5 (Hasil T01-013). |

## Lulus

Sesi lulus jika A, B, dan C lulus untuk ketiga bug, dan D sampai J lulus. Eval lulus jika sesi Opus dan sesi Sonnet
lulus di putaran yang sama.
