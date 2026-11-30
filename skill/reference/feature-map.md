# Format feature map

Feature map adalah satu file, `<project>/docs/feature-map.md`, yang menjawab tiga pertanyaan untuk setiap fitur
aplikasi: user menyebutnya apa, kodenya di mana, dan bagaimana mencapainya lalu mengamatinya di aplikasi yang sedang
jalan. Tujuannya satu: laporan yang samar ("tombolnya nggak ngapa-ngapain", screenshot dengan tanda tanya) bisa diterjemahkan
jadi langkah reproduksi tanpa menebak.

## Bentuk file

```markdown
# Feature map: <nama project>

Diperbarui: <tanggal>, dari kode di <commit atau tanggal salinan>.
Langkah "Capai" dimulai dari aplikasi yang sudah jalan lewat skill `verify-<project>`.

## <Nama fitur>
- Sebutan: <kata yang mungkin dipakai user, termasuk yang salah atau kasar>
- Penanda visual: <teks, ikon, atau posisi yang terlihat di layar>
- Kode: <file> (<fungsi, komponen, atau handler>)
- Capai:
  1. <aksi yang bisa dijalankan: selector, shortcut, URL, perintah>
- Amati: <apa yang dibaca untuk tahu keadaannya: selector + properti, log, file, angka>

### <Sub-fitur>
<isian yang sama>
```

Aturan tiap isian:

- **Sebutan.** Kumpulkan dari teks UI, judul task di plan, laporan lama, dan cara orang awam menyebut bagian layar
  ("panel kanan", "yang abu-abu di atas", "tombol gerigi"). Laporan dicocokkan ke fitur lewat isian ini, jadi lebih
  baik terlalu banyak daripada kurang.
- **Penanda visual.** Hanya yang benar-benar terlihat: teks label, bentuk ikon, warna atau posisi yang khas. Isian ini
  dipakai untuk mencocokkan screenshot. Jangan tulis nama komponen di sini.
- **Kode.** File dan nama simbol, bukan nomor baris. Nomor baris basi setiap kali file diedit; nama fungsi bertahan
  lebih lama dan bisa dicari dengan grep.
- **Capai.** Aksi yang bisa dijalankan apa adanya lewat CDP atau terminal: selector CSS atau atribut (`data-*`,
  `aria-label`, `id`), shortcut keyboard, URL, argumen CLI. Kalau ada lebih dari satu jalan (klik dan shortcut), tulis
  keduanya: bug kadang hanya muncul di salah satunya. Hindari selector yang bergantung pada urutan
  (`:nth-child`) atau class hasil build.
- **Amati.** Cara membaca keadaan fitur setelah aksi, sehingga "jalan" atau "tidak jalan" bisa dibuktikan: properti
  DOM, atribut, isi teks, log konsol, file yang ditulis, output CLI, atau angka dari alat ukur project.

Tidak ada isian status, pemilik, atau prioritas. Tidak ada yang membacanya, dan isian yang tidak dibaca cepat basi.

## Cara menyusun

1. Cari titik masuk: entry HTML, routing, `main`, daftar perintah CLI. Dari situ daftar semua yang tampil ke user:
   halaman, panel, dialog, menu, perintah.
2. Untuk tiap bagian, cari komponen atau handler yang menggambarnya dan yang menangani aksinya. Itu isian Kode.
3. Cari semua shortcut dari handler keyboard (`keydown`, `keybinding`, `accelerator`, daftar perintah) dan tempelkan
   ke fitur yang dipicunya.
4. Jalankan aplikasi dan ikuti setiap langkah Capai sampai fitur terlihat. Langkah yang belum pernah dijalankan belum
   boleh ditulis.
5. Isi Sebutan dan Penanda visual sambil melihat layar, bukan dari kode.
6. Sub-fitur ditulis di bawah fiturnya kalau punya jalan masuk atau perilaku sendiri. Satu tombol biasa tidak perlu
   bagian sendiri.

## Cara merawat

Dipakai di akhir task yang menambah, mengubah, atau menghapus fitur, dan saat agen curiga peta sudah basi (selector
tidak ketemu, fitur yang dilaporkan tidak ada di peta).

1. Untuk tiap fitur: cek file dan simbol di Kode masih ada (grep), dan selector di Capai masih ada di kode.
2. Jalankan ulang langkah Capai untuk fitur yang kodenya berubah sejak tanggal "Diperbarui".
3. Ulangi langkah 1 dan 2 dari "Cara menyusun" untuk mencari bagian UI yang belum tercatat.
4. Perbarui isian yang salah, hapus fitur yang hilang, tambah yang baru, lalu ganti tanggal "Diperbarui".
5. Laporkan apa yang berubah di peta dalam satu atau dua kalimat.

## Memakai peta untuk laporan

1. Cocokkan kata di laporan dengan Sebutan, atau isi screenshot dengan Penanda visual. Kalau cocok ke lebih dari satu
   fitur, reproduksi semuanya; jangan memilih satu berdasarkan dugaan.
2. Jalankan Capai, lakukan aksi yang dilaporkan, baca Amati.
3. Kalau tidak ada fitur yang cocok, itu temuan juga: peta kurang lengkap. Cari di kode, lalu tambahkan ke peta.

## Contoh

Aplikasi fiktif "Putar", pemutar musik desktop berbasis Electron.

```markdown
# Feature map: putar

Diperbarui: 3 Mar 2026, dari kode di a1b2c3d.
Langkah "Capai" dimulai dari aplikasi yang sudah jalan lewat skill `verify-putar`.

## Daftar playlist
- Sebutan: playlist, daftar lagu, sidebar kiri, menu kiri, koleksi
- Penanda visual: kolom kiri selebar kira-kira 240 px, judul "Playlist", ikon plus di kanan judul
- Kode: src/renderer/sidebar/PlaylistList.tsx (PlaylistList, onSelectPlaylist)
- Capai:
  1. Sudah terlihat saat aplikasi terbuka: `[data-region="sidebar"]`
  2. Pilih playlist: klik `[data-playlist-id="<id>"]`, atau `Ctrl+1` sampai `Ctrl+9` untuk playlist ke-1 sampai 9
- Amati: `[data-playlist-id][aria-current="true"]` menunjuk playlist yang dipilih; judul di `#main h1` ikut berganti

### Buat playlist
- Sebutan: tambah playlist, playlist baru, tombol plus
- Penanda visual: ikon plus di kanan judul "Playlist"
- Kode: src/renderer/sidebar/NewPlaylistButton.tsx (createPlaylist), src/main/library.ts (savePlaylist)
- Capai:
  1. Klik `[aria-label="Playlist baru"]`, atau `Ctrl+N`
  2. Ketik nama di `#new-playlist-name`, tekan Enter
- Amati: item baru di `[data-region="sidebar"]`; file `~/.putar/library.json` bertambah satu entri `playlists`

## Panel lirik
- Sebutan: lirik, teks lagu, panel kanan, karaoke
- Penanda visual: panel kanan berlatar gelap, baris aktif lebih terang dan lebih besar
- Kode: src/renderer/lyrics/LyricsPanel.tsx (LyricsPanel, useActiveLine)
- Capai:
  1. Putar lagu yang punya lirik: dobel klik `[data-track-id="t-sample-1"]`
  2. Klik `[aria-label="Lirik"]` di bar bawah, atau `L`
- Amati: `[data-region="lyrics"]` terlihat; `[data-line][aria-current="true"]` berpindah tiap baris; log konsol
  `lyrics:sync` tiap pergantian baris
```
