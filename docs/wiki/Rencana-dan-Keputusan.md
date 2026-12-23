# Rencana dan keputusan

Dokumen ini acuan arah QwikTry. Kalau ada keputusan yang berubah, ubah di sini juga beserta alasannya.

## Tujuan

Guru SMA bisa menyiapkan latihan bergaya TKA dan SNBT sendiri, lalu siswa mengerjakannya dari HP, tablet, atau laptop. Dipakai untuk ujian kelas maupun kuis singkat.

**Di luar cakupan untuk saat ini:** SD dan SMP, skor setara IRT, janji "anti-curang", dan satu server bersama untuk banyak sekolah.

## Tahap

### Tahap 1: demo

- [x] Ganti nama ke QwikTry, pindah ke Bun, perbarui dependency
- [x] Ganti font komersial dengan font berlisensi bebas
- [x] Soal demo asli, bukan salinan dari situs lain
- [x] Alur peserta, pengawas, dan admin tanpa login
- [x] Tempel soal dari Word tanpa AI
- [x] Tes otomatis dan CI
- [x] Wiki terbit otomatis dari `docs/wiki`
- [x] Hapus font komersial dari riwayat git
- [ ] Pasang demo di Vercel
- [ ] Coba demo di beberapa HP Android dan iPhone asli

### Tahap 2: versi sekolah

- [ ] Database Postgres dan pemasangan lewat Docker Compose
- [ ] Login guru, dengan peran admin sekolah, guru, dan pengawas
- [ ] Kunci jawaban dan penilaian hanya di server
- [ ] Waktu mengikuti jam server
- [ ] Tahan internet putus: seluruh soal diunduh di awal, jawaban disimpan di HP, lalu dikirim ulang saat tersambung
- [ ] Penghapusan data peserta otomatis setelah batas waktu
- [ ] Pencadangan dan pemulihan
- [ ] Uji beban dengan jaringan yang sengaja dibuat buruk

**Selesai jika** 40 HP bisa menyelesaikan satu ujian dengan internet yang putus 2 menit di tengah jalan, tanpa satu jawaban pun hilang.

### Tahap 3: AI dan impor

- [ ] Impor dari Word (.docx) dan foto
- [ ] AI menyusun draf dari teks, dokumen, atau foto, dengan API key milik sekolah
- [ ] Guru wajib memeriksa setiap draf sebelum bisa dipakai
- [ ] Bank soal dan analisis butir soal

### Tahap 4: uji coba

- [ ] Satu kelas, satu sekolah
- [ ] Perbaikan dari temuan uji coba
- [ ] Panduan pemasangan untuk jasa instalasi

## Keputusan

| Topik | Keputusan | Alasan |
| --- | --- | --- |
| Pemasangan | Satu instalasi per sekolah | Data antarsekolah terpisah, dan cocok dengan jasa instalasi |
| Hosting | Postgres biasa dan Docker | Bisa di VPS, server sekolah, atau cloud. Vercel hanya untuk demo |
| Pendapatan | Jasa instalasi dan pendampingan | Kodenya tetap gratis |
| Lisensi | AGPL-3.0 | Versi modifikasi yang dijalankan sebagai layanan wajib dibuka |
| Kemiripan | Alur dan fungsi mengikuti aplikasi resmi, identitas visualnya tidak | Siswa terbiasa dengan alurnya tanpa salah mengira ini aplikasi resmi |
| Login siswa | Nomor peserta dan token, tanpa akun | Data anak yang disimpan sesedikit mungkin |
| Token | Dibuat guru per sesi, dengan jam mulai dan berakhir | Sama seperti ujian resmi. Untuk latihan bebas, daftar peserta boleh kosong |
| Kecurangan | Catat saat peserta keluar halaman, pengawas yang menilai | Browser tidak bisa mengunci HP |
| Nilai | Skor mentah dengan bobot yang diatur guru | Skor resmi SNBT memakai IRT yang tidak bisa ditiru dari satu kelas |
| Nilai soal kompleks | Sebagian nilai, pilihan salah mengurangi | Bisa dimatikan per ujian |
| AI | Pilihan, bukan syarat. Key disimpan terenkripsi di server | Guru tanpa key tetap bisa memakai semuanya |
| Layar HP | Teks dan soal dibagi atas-bawah dengan pembatas yang bisa digeser | Peserta tidak perlu bolak-balik antara teks dan soal |

### Yang sengaja berbeda dari simulasi resmi

Pembandingnya simulasi TKA Pusmendik, Desember 2026.

| Aplikasi resmi | QwikTry | Alasan |
| --- | --- | --- |
| Username, password, lalu tanggal lahir | Nomor peserta dan token | Tanggal lahir anak tidak perlu disimpan |
| Token tampil di layar peserta (khusus simulasi) | Token hanya diketahui guru dan pengawas | Sama seperti ujian sungguhan |
| Gambar besar terpotong dan harus digulir | Gambar tampil utuh, ketuk untuk memperbesar | Grafik langsung terbaca, terutama di HP |
| Tombol Informasi Soal | Tidak ada | Isinya kosong di soal yang diperiksa |
| Penutup langsung meminta konfirmasi | Menampilkan jumlah soal kosong dan ragu-ragu dulu | Mencegah selesai terlalu cepat |

## Risiko yang dipantau

- **Internet sekolah.** Uji coba lama dengan 25 siswa bermasalah karena internet naik turun, jadi ketahanan jaringan menjadi syarat selesai tahap 2.
- **Layar HP berbeda dari hari H.** Siswa tetap perlu berlatih di komputer sebelum TKA dan UTBK.
- **Hak cipta soal.** Teks dari media atau buku tidak otomatis boleh disebar ulang. Repo ini hanya memuat soal asli.
- **Format ujian berubah.** Jumlah subtes, nama, dan waktunya diatur guru, tidak ditanam di kode.
