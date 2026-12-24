# Privasi dan AI

Panduan praktis, bukan nasihat hukum. Untuk keputusan resmi, tanyakan ke dinas pendidikan atau penasihat hukum sekolah.

## Data siswa di QwikTry

| Data | Untuk apa | Disimpan sampai |
| --- | --- | --- |
| Nomor dan nama | Mencocokkan peserta dengan nilainya | Batas penyimpanan yang diatur sekolah, bawaannya 6 bulan |
| Jawaban dan nilai | Hasil latihan | Sama |
| Catatan keluar dari halaman ujian | Bahan pertimbangan pengawas | Sama |

Datanya ada di server yang dipilih sekolah. Admin sekolah mengatur lama penyimpanannya di **Akun dan data**. Salinan di file cadangan tidak ikut terhapus otomatis, jadi hapus juga cadangan yang lama.

## Yang perlu disiapkan sekolah

[UU Nomor 27 Tahun 2022 tentang Pelindungan Data Pribadi](https://jdih.komdigi.go.id/produk_hukum/view/id/832/t/undangundang%2Bnomor%2B27%2Btahun%2B2022) mengatur data anak secara khusus.

- **Persetujuan orang tua atau wali.** Pasal 25 mewajibkannya untuk memproses data anak. Periksa apakah persetujuan yang sudah dimiliki sekolah mencakup latihan ujian daring.
- **Lokasi server.** Pasal 56 mengatur pengiriman data ke luar negeri. Server di Indonesia lebih sederhana. Vercel dan Neon di [uji coba gratis](Uji-Coba-Gratis) berada di Singapura.
- **Seperlunya saja.** Nomor dan nama panggilan cukup untuk latihan. Jangan memasukkan NIK, alamat, atau nomor telepon.
- **Penanggung jawab.** Tentukan siapa yang memegang akun admin dan siapa yang dihubungi jika data bocor.

## Memakai AI untuk menyusun soal

QwikTry tidak terhubung ke layanan AI mana pun. QwikTry menyiapkan perintah, guru menempelkannya ke AI pilihannya, lalu membawa jawabannya kembali. Di versi sekolah, fitur ini mati sampai admin mengizinkannya di **Akun dan data**.

**Yang tidak boleh dikirim ke AI:**

- nama, nomor, foto, nilai, atau jawaban siswa, termasuk yang tertulis di foto lembar soal
- soal ujian yang masih rahasia
- buku atau soal berbayar yang tidak boleh dibagikan

Akun AI gratis sering memakai isi percakapan untuk mengembangkan produknya. Periksa pengaturan privasinya, dan ikuti aturan sekolah tentang akun mana yang boleh dipakai.

**Setiap soal dari AI adalah draf.** Kerjakan sendiri soalnya, lalu cocokkan kunci dan pembahasannya. Sesi tidak bisa dibuka sebelum semua draf disetujui.

## Kenapa tidak memakai API key

[Ketentuan Gemini API](https://ai.google.dev/gemini-api/terms) yang berlaku sejak 23 Maret 2026 melarang pemakaiannya di aplikasi yang ditujukan untuk, atau mungkin diakses oleh, orang di bawah 18 tahun. Siswa SMA mengerjakan ujian di aplikasi yang sama, jadi sambungan langsung berisiko melanggar aturan itu walaupun hanya guru yang memakainya.
