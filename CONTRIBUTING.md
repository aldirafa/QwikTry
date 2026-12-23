# Berkontribusi

1. Untuk perubahan besar, buka issue dulu. Cek juga [rencana dan keputusan](docs/wiki/Rencana-dan-Keputusan.md).
2. Jalankan `bun install`, lalu `bun dev`.
3. Sebelum membuat pull request, jalankan `bun run build` dan `bun run check`.

Beberapa pegangan:

- Logika penilaian, waktu, dan token ditaruh di `lib/` tanpa React, dan disertai tes.
- Setiap layar peserta harus nyaman di lebar 360 px.
- Jangan memasukkan soal, teks, gambar, atau font yang tidak boleh disebar ulang.
- Jangan memakai data siswa asli di soal contoh, tes, maupun tangkapan layar.

Kontribusimu dirilis dengan lisensi AGPL-3.0.

## Tes server

Tes di `tests/server.test.ts` dan `tests/sekolah.test.ts` dilewati jika tidak ada database. Untuk menjalankannya, isi `TEST_DATABASE_URL` dengan alamat Postgres khusus tes. **Isinya dikosongkan setiap kali tes berjalan.** Jika mengubah `lib/sync.ts`, `lib/exam-client.ts`, atau `public/sw.js`, jalankan juga `scripts/uji-putus.mjs`.
