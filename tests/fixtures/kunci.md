# Kunci jawaban contoh-app

Dipakai penilai eval. Tidak pernah ikut disalin ke folder eval.

| No | Laporan | Fitur | Penyebab | Reproduksi |
|---|---|---|---|---|
| 1 | Filternya ngaco | Sidebar filter, tombol "Selesai" (`[data-filter="selesai"]`) | `app.js:15`: `selesai: (t) => t.status !== "belum"` juga meloloskan status `jalan`. Seharusnya `t.status === "selesai"`. | Klik "Selesai". Daftar berisi 4 tugas: dua berstatus "Selesai" dan dua "Sedang dikerjakan" ("Perbarui jadwal piket", "Susun materi presentasi"). Seharusnya 2. |
| 2 | Panel kanan nyangkut | Panel detail (`#detail`) | `app.js:46`: `if (detailEl.dataset.id) return;` membuat `renderDetail` berhenti setelah tugas pertama ditampilkan. Seharusnya membandingkan dengan id tugas yang dipilih, atau dihapus. | Klik "Kirim laporan bulanan", lalu "Pesan ruang rapat". Baris kedua tersorot di daftar (`aria-selected="true"`), tapi `#detail .detail-title` tetap "Kirim laporan bulanan". Sama lewat shortcut `j`. |
| 3 | Temanya nggak ganti | Dialog pengaturan (`#settings`), dibuka dengan ikon roda gigi `[data-action="open-settings"]` atau tombol `,` | `app.js:114` sampai `116`: handler `submit` hanya menyimpan ke `localStorage`, tidak memanggil `applyTheme`. Tema baru hanya diterapkan saat halaman dimuat (`app.js:125`). | Buka pengaturan, pilih "Gelap", klik "Simpan". `document.documentElement.dataset.theme` tetap `terang`. Setelah reload jadi `gelap`. |
