# Panduan guru

> Di [demo](https://qwiktry.vercel.app), semua yang kamu buat hanya ada di browser yang kamu pakai. Bagian bertanda **versi sekolah** butuh [server sekolah](Panduan-Pemasangan).

## Masuk (versi sekolah)

Akunmu dibuat admin sekolah. Kata sandi darinya harus diganti saat pertama masuk. Kalau lupa, minta admin membuatkan yang baru.

Ujian buatanmu hanya terlihat olehmu dan admin. Pilih **Bagikan** agar guru lain bisa ikut mengedit. Mereka akan melihat soal beserta kuncinya.

## Mengimpor soal dari Word

Di halaman **Admin**, pilih **Buat ujian**, lalu **Impor soal**. Pilih berkas `.docx`, atau tempel teksnya. Berkasnya dibaca di browsermu saja, tidak dikirim ke mana pun.

Tipe soal dikenali dari bentuk tulisannya:

```text
1. Ibu kota Provinsi Jawa Barat adalah …
A. Bandung
B. Bogor
C. Bekasi
Kunci: A
Pembahasan: Bandung menjadi pusat pemerintahan provinsi.

2. Manakah yang termasuk bilangan prima?
A. 2
B. 3
C. 4
Kunci: A, B

3. Tentukan benar atau salah.
- Matahari adalah bintang. (Benar)
- Bulan adalah planet. (Salah)

4. Hasil dari $2^5$ adalah …
Kunci: 32
```

| Tulisan | Menjadi |
| --- | --- |
| Pilihan dengan satu kunci | Pilihan ganda |
| Pilihan dengan beberapa kunci | Pilihan ganda kompleks |
| Baris `- pernyataan (Benar)` atau `(Salah)` | Benar/Salah |
| Kunci tanpa pilihan | Isian singkat. Pisahkan beberapa jawaban dengan `atau` |

Nomor soal harus berurutan. **Selalu periksa hasilnya**, terutama kunci yang ditebak.

### Yang dikenali dari berkas .docx

- Nomor dan huruf otomatis, tabel, gambar, pangkat, dan rumus dari menu **Insert > Equation**.
- Kunci di bawah soal, di akhir dokumen, atau dari satu pilihan yang diberi warna atau dicetak tebal.
- Tabel pernyataan dengan dua kolom terakhir Benar dan Salah, lalu tanda centang di salah satunya.
- Teks bacaan yang diawali kalimat seperti "Bacalah teks berikut untuk soal nomor 1 sampai 3".

### Yang belum bisa

- Rumus MathType dan Equation 3.0. Ketik ulang, atau tempel sebagai foto.
- Grafik dan bentuk yang digambar langsung di Word. Simpan sebagai gambar dulu.
- Berkas `.doc` lama dan PDF. Untuk `.doc`, simpan ulang sebagai `.docx`.

Halaman impor memberi tahu soal mana yang perlu dibetulkan.

## Teks di sebelah soal

Pilih **Tambah teks bacaan**, isi teksnya, lalu pilih teks itu di setiap soal yang memakainya.

## Subtes seperti SNBT

Pilih **Tambah subtes dengan timer sendiri**. Peserta mengerjakan subtes berurutan dan tidak bisa kembali ke subtes sebelumnya.

## Membuka sesi

1. Pilih **Buka sesi** dan tentukan kapan token mulai dan berakhir. Jadwal ini mengatur kapan peserta boleh **masuk**. Peserta yang sudah masuk tetap mendapat waktu penuh.
2. Untuk ujian kelas, tempel daftar peserta dari Excel: kolom nomor, lalu kolom nama. Untuk latihan bebas, kosongkan. Di versi sekolah, simpan daftarnya sekali di **Kelas**, lalu tinggal pilih.
3. Di versi sekolah, centang pengawasnya. Mereka bisa memantau tanpa melihat soal dan nilai.
4. Bagikan token atau tautannya.

Mengedit ujian tidak mengubah sesi yang sudah dibuat. Buat sesi baru untuk memakai soal yang sudah diperbarui.

## Mengawasi

| Tanda | Arti |
| --- | --- |
| Bulatan gelap | Sudah dijawab |
| Bulatan kuning | Ragu-ragu |
| Lingkaran biru | Soal yang sedang dibuka |
| Keluar halaman | Peserta membuka aplikasi lain, atau layarnya terkunci |
| Terputus | Tidak ada kabar selama 20 detik |

Lewat **Kelola**, pengawas bisa menambah 5 menit atau mengakhiri ujian seorang peserta.

### Kejadian khusus (versi sekolah)

| Kejadian | Yang dilakukan |
| --- | --- |
| Internet peserta putus | Biarkan melanjutkan. Jawabannya tersimpan di gawainya dan terkirim sendiri |
| Waktu habis saat internet putus | Gawainya terkunci tepat waktu. Jika pengawas menambah waktu, ujiannya terbuka lagi setelah tersambung |
| **Terkirim terlambat** | Jawaban tiba setelah waktu habis. Putuskan **Terima** atau **Tolak** lewat **Kelola** |
| HP rusak atau habis baterai | Peserta masuk di gawai lain dan memilih **Minta pindah**. Cocokkan kode tiga angkanya, lalu izinkan |
| Peserta tidak sengaja menekan selesai | **Kelola**, lalu **Buka lagi** |
| Nomor salah dipakai orang lain | **Kelola**, lalu **Lepas nomor ini**, selama ujiannya belum dimulai |

Data siswa dihapus otomatis setelah batas yang diatur admin, bawaannya 6 bulan. Unduh nilainya sebelum itu. Halaman utama mengingatkan mulai 30 hari sebelumnya.

## Menyusun soal dengan AI

Di penyusun soal, pilih **Bantuan AI**. Tidak perlu API key.

1. Pilih membuat soal baru, atau menyalin soal dari foto atau dokumen. Isi topik, jumlah, dan tipenya.
2. Salin perintahnya, lalu tempel ke AI yang biasa kamu pakai. Lampirkan foto atau dokumennya di sana.
3. Salin seluruh jawabannya, tempel kembali ke QwikTry, lalu tambahkan.
4. Buka setiap draf, kerjakan soalnya, lalu pilih **Sudah benar, setujui**. Sesi baru bisa dibuka setelah semua draf disetujui.

Di versi sekolah, admin harus mengizinkannya dulu. Baca [aturan privasinya](Privasi-dan-AI) sebelum memakai.

## Memakai lagi soal lama

Di penyusun soal, pilih **Bank soal**. Isinya soal dari semua ujian lain yang bisa kamu buka. Soal disalin beserta gambar dan teks bacaannya, jadi mengubahnya tidak mengubah ujian asalnya.

## Analisis soal

Di papan pengawas, pilih **Analisis soal** setelah ada peserta yang selesai.

| Istilah | Artinya |
| --- | --- |
| Tingkat kesukaran | Rata-rata nilai peserta di soal itu. Di bawah 30% sukar, di atas 70% mudah |
| Daya pembeda | Selisih 27% peserta bernilai tertinggi dan terendah. Mulai 0,40 baik, di bawah 0,20 lemah |
| Perlu dicek | Kuncinya mungkin salah, atau pengecohnya tidak ada yang memilih |

Daya pembeda dihitung mulai 10 peserta. Di bawah 30 peserta, anggap hasilnya petunjuk awal saja.

## Penilaian

- **Pilihan ganda kompleks:** pilihan benar menambah nilai, pilihan salah mengurangi, dan paling rendah 0.
- **Benar/Salah:** nilai dibagi rata per pernyataan.
- **Beri nilai sebagian** bisa dimatikan. Soal kompleks lalu hanya bernilai jika benar semua.
