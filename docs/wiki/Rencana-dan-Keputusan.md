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
- [x] Pasang demo di Vercel
- [x] Coba demo di iPhone asli
- [ ] Coba demo di beberapa HP Android asli

### Tahap 2: versi sekolah

Bagian 1, ujian tahan internet putus:

- [x] Database Postgres
- [x] Kunci jawaban dan penilaian hanya di server
- [x] Waktu mengikuti jam server
- [x] Tahan internet putus: seluruh soal diunduh di awal, jawaban disimpan di gawai, lalu dikirim ulang saat tersambung
- [x] Uji 40 peserta di browser dengan internet yang diputus 2 menit

Bagian 2, untuk guru dan pengawas:

- [x] Login dengan peran admin sekolah, guru, dan pengawas
- [x] Penyusun soal dan pembuatan sesi memakai database
- [x] Papan pengawas: tambah waktu, buka lagi, tanda "terkirim terlambat", izin ganti gawai
- [x] Peserta yang terkunci saat internet putus bisa melanjutkan jika pengawas menambah waktu

Bagian 3, untuk pemasangan:

- [x] Pemasangan lewat Docker Compose, termasuk HTTPS
- [x] Penghapusan data peserta otomatis setelah batas waktu
- [x] Pencadangan dan pemulihan
- [x] Pembatasan percobaan login dan token

**Selesai jika** 40 HP bisa menyelesaikan satu ujian dengan internet yang putus 2 menit di tengah jalan, tanpa satu jawaban pun hilang. Sudah lolos dengan 40 browser di satu komputer. Dengan 40 HP sungguhan dilakukan di tahap 4.

### Tahap 3: AI dan impor

- [x] Impor dari Word (.docx), termasuk nomor otomatis, tabel, gambar, dan rumus
- [x] Soal baru, atau salinan dari foto dan dokumen, lewat AI milik guru tanpa API key
- [x] Guru wajib memeriksa setiap draf sebelum bisa dipakai
- [x] Bank soal dan analisis butir soal

### Tahap 4: uji coba

- [ ] Satu kelas, satu sekolah
- [ ] Perbaikan dari temuan uji coba
- [x] Panduan pemasangan untuk jasa instalasi
- [ ] Pemasangan pertama di VPS sungguhan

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
| Server sekolah | VPS dengan alamat sendiri, dibayar sekolah | Siswa bisa memakai kuota sendiri saat Wi-Fi bermasalah, dan perawatan bisa dari jauh |
| Login guru | Username dan kata sandi buatan admin sekolah | Tidak perlu layanan email. Google Workspace atau Microsoft 365 dikerjakan per kasus |
| Waktu habis saat internet putus | Terkunci tepat waktu di gawai, dikirim nanti dengan tanda terlambat | Jam gawai bisa diakali, jadi pengawas yang memutuskan |
| Ganti gawai | Harus diizinkan pengawas | Mencegah nomor peserta dipakai orang lain. Jawaban yang belum terkirim tidak ikut pindah |
| Kepemilikan soal | Guru hanya melihat ujiannya sendiri dan yang dibagikan. Admin melihat semua | Soal ujian tidak mudah bocor antarguru |
| Akun pengawas | Hanya papan pantau sesi yang ditugaskan, tanpa soal, kunci, dan nilai | Pengawas sering bukan guru mata pelajarannya |
| Daftar siswa | Disimpan per kelas, hanya nomor dan nama, dipakai bersama semua guru | Tidak perlu menempel ulang setiap ujian |
| Bank soal | Mencari di semua ujian yang boleh dibuka guru, lalu menyalin soalnya | Tidak ada gudang terpisah yang harus dirawat, dan hak aksesnya tetap sama |
| Sambungan ke AI | Tidak ada. Guru menyalin perintah ke AI miliknya, lalu menempelkan jawabannya | Ketentuan Gemini API melarang aplikasi yang mungkin diakses anak di bawah 18 tahun. Tidak ada key yang harus dijaga, dan guru bebas memilih AI |
| Izin memakai AI | Mati sampai admin sekolah menyalakannya | Sekolah yang bertanggung jawab atas datanya |
| Data yang dikirim ke AI | Hanya materi dan foto soal, dikirim oleh guru sendiri | QwikTry tidak pernah mengirim data siswa ke AI |
| Hasil AI | Selalu draf. Sesi tidak bisa dibuka sebelum tiap soalnya disetujui guru | AI bisa salah, terutama kuncinya |
| Data siswa | Dihapus otomatis setelah 6 bulan, bisa diubah sekolah | Cukup untuk satu semester |
| Pembahasan di versi sekolah | Muncul setelah token berakhir dan semua peserta selesai | Peserta yang selesai duluan tidak bisa membagikan kuncinya |
| AI | Pilihan, bukan syarat | Guru yang tidak memakainya tetap bisa memakai semua fitur lain |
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
