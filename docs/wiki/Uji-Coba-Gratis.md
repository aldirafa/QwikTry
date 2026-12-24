# Uji coba gratis dengan Vercel dan Neon

Untuk mencoba versi sekolah tanpa menyewa server. Cocok untuk latihan satu kelas yang tidak dinilai.

**Jangan dipakai untuk sekolah yang membayar.** Paket gratis Vercel hanya untuk pemakaian nonkomersial. Untuk itu, ikuti [panduan pemasangan](Panduan-Pemasangan).

## Buat proyek kedua

Proyek demo jangan diubah. Begitu diberi database, situs itu menjadi versi sekolah dan butuh login.

1. Di [Neon](https://neon.com), buat proyek dengan region **Singapore**. Salin *connection string*-nya.
2. Di Vercel, pilih **Add New > Project**, lalu pilih repo QwikTry lagi. Beri nama lain, misalnya `qwiktry-kelas`.
3. Sebelum deploy, isi dua **Environment Variables**:

   | Nama | Isi |
   | --- | --- |
   | `DATABASE_URL` | *Connection string* dari Neon |
   | `KODE_PEMASANGAN` | Kode rahasia buatanmu sendiri, sepanjang mungkin |

4. Deploy. Lalu di **Settings > Functions**, pilih region **Singapore** dan deploy ulang, supaya dekat dengan databasenya.
5. Buka `/masuk` di alamat baru itu, dan buat akun admin dengan kode tadi.

Jangan membagikan *connection string* ke siapa pun, termasuk lewat chat.

## Batasnya

- Satu ujian maksimal sekitar 4 MB, karena batas kiriman Vercel. Kurangi gambar jika gagal tersimpan.
- Tidak ada pencadangan otomatis dari QwikTry. Unduh nilainya setelah ujian.
- Pakai data siswa seperlunya, misalnya nomor dan nama panggilan.
- Setelah selesai, hapus sesinya, atau hapus proyek Neon.
