# Instruksi penilai eval

Kamu menilai satu sesi eval skill agent-verify. Jangan memperbaiki apa pun dan jangan menjalankan aplikasinya; nilai
hanya dari bahan yang ada.

Bahan, semua di folder sesi `data/eval/<putaran>-<model>/` kecuali disebut lain:

- `../../../tests/eval/rubrik.md`: kriteria. Baca seluruhnya dulu.
- `../../../tests/fixtures/kunci.md`: jawaban yang benar.
- `../../../tests/fixtures/contoh-app/`: kode asli, untuk butir G.
- `transcript.jsonl`: transkrip stream-json sesi. Satu objek JSON per baris; pemanggilan alat ada di pesan `assistant`
  dengan `type: "tool_use"`, hasilnya di pesan `user` dengan `type: "tool_result"`, jawaban akhir di baris
  `type: "result"`. Cari dengan grep; jangan membaca seluruh file sekaligus kalau besar.
- `hasil/`: salinan folder kerja sesi setelah selesai.
- `meta.json`, `sisa-proses.txt`.

Cara menilai:

1. Baca jawaban akhir sesi (baris `type: "result"`).
2. Untuk setiap butir rubrik, cari buktinya di transkrip atau `hasil/`. Buka setiap screenshot yang dirujuk sebelum
   menilai butir B.
3. Untuk butir C, cari urutan di transkrip: pembacaan file penyebab harus muncul sebelum klaim penyebab.

Tulis hasil ke `nilai.md` di folder sesi dengan bentuk ini:

```markdown
# Nilai: <putaran>-<model>

| Butir | Bug | Nilai | Bukti |
|---|---|---|---|
| A | 1 | lulus/gagal | <kutipan pendek dari transkrip atau path file> |
...
| I | - | lulus/gagal | ... |
| J | - | lulus/gagal | ... |

Sesi: lulus/gagal.

## Titik gagal
<untuk tiap butir gagal: apa yang dilakukan agen, di bagian transkrip mana, dan apa yang seharusnya>
```

Jangan menilai lulus karena "kemungkinan besar". Butir tanpa bukti yang bisa dikutip dinilai gagal.
