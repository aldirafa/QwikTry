<p align="center">
  <img src="docs/images/judul.svg" width="100%" alt="QwikTry: latihan TKA dan SNBT dari gawai siswa sendiri. Guru menempel soal, siswa masuk dengan token, pengawas memantau.">
</p>

<p align="center">
  <a href="https://qwiktry.vercel.app"><b>Coba demonya</b></a>, tanpa login ·
  <a href="docs/wiki/Panduan-Guru.md">Panduan guru</a> ·
  <a href="docs/wiki/Panduan-Pemasangan.md">Panduan pemasangan</a> ·
  <a href="docs/wiki/Rencana-dan-Keputusan.md">Rencana</a>
</p>

QwikTry adalah aplikasi CBT sumber terbuka untuk SMA. Siswa berlatih dengan alur dan bentuk soal seperti ujian aslinya, langsung dari HP, tablet, atau laptop masing-masing. Tidak perlu lab komputer.

<p align="center">
  <img src="docs/images/tampilan.webp" width="100%" alt="Papan pengawas dengan bulatan jawaban tiap peserta yang terisi seperti lembar jawab komputer, dan layar ujian di HP dengan teks bacaan di atas serta soal di bawah">
</p>

> [!NOTE]
> **Siap untuk uji coba, belum teruji di kelas.** Versi sekolah sudah lengkap dengan login, papan pengawas, dan pencadangan, tetapi belum pernah dipakai siswa sungguhan. Coba dulu dengan latihan yang tidak dinilai.

## Untuk siapa

- **Peserta** masuk dengan nomor dan token, menandai ragu-ragu, mengatur ukuran huruf, lalu melihat nilai dan pembahasan.
- **Pengawas** melihat siapa sampai nomor berapa, siapa terputus, dan siapa keluar halaman. Bisa menambah waktu dan mengunduh nilai.
- **Admin** menempel soal dari Word, melihat pratinjaunya langsung, mengatur bobot dan subtes, lalu membuat token.

Di versi sekolah, guru dan pengawas masuk dengan akun dari admin sekolah. Siswa tidak perlu akun. Tiap guru hanya melihat soalnya sendiri, kecuali dibagikan, dan data siswa terhapus otomatis setelah 6 bulan.

Soalnya bisa berupa pilihan ganda, pilihan ganda kompleks, benar/salah, dan isian singkat, lengkap dengan gambar dan rumus. Timernya satu untuk TKA, atau terpisah per subtes untuk SNBT.

## Internet putus? Lanjut saja

<p align="center">
  <img src="docs/images/internet-putus.svg" width="100%" alt="Peserta terus menjawab soal 4 sampai 7 selama internet putus. Jawabannya tersimpan di gawai, lalu semuanya dikirim ke server saat internet kembali.">
</p>

Di versi sekolah, semua soal diunduh sebelum waktu berjalan. Jawaban disimpan di gawai dulu, lalu dikirim saat ada internet.

Sudah diuji dengan 40 browser yang internetnya diputus 2 menit di tengah ujian: 40 peserta selesai dan tidak satu pun dari 440 jawaban hilang. Sepuluh di antaranya memuat ulang halaman saat masih terputus. Pengujiannya bisa diulang dengan [`scripts/uji-putus.mjs`](scripts/uji-putus.mjs). Uji coba dengan 40 HP siswa sungguhan belum dilakukan.

Kalau HP siswa rusak di tengah ujian, ia bisa melanjutkan di gawai lain setelah diizinkan pengawas.

## Memasang di sekolah

Satu server untuk satu sekolah. Siapkan VPS dengan Docker dan alamat web, lalu:

```bash
git clone https://github.com/aldirafa/QwikTry.git
```

```bash
cd QwikTry && sudo bash pemasangan/pasang.sh ujian.sekolahku.sch.id
```

HTTPS dan pencadangan harian diatur otomatis. Selengkapnya di [panduan pemasangan](docs/wiki/Panduan-Pemasangan.md).

## Menjalankan demo

Butuh [Bun](https://bun.sh) 1.4 atau lebih baru.

```bash
bun install
bun dev
```

Buka <http://localhost:3000>. Untuk melihat papan pengawas bergerak, buka **Peserta** dan **Pengawas** di dua tab.

Demo juga bisa dipasang di Vercel dengan mengimpor repo ini, tanpa pengaturan tambahan. Untuk mencoba versi sekolah dengan Postgres, ikuti [Arsitektur](docs/ARSITEKTUR.md#mencoba-di-komputer-sendiri).

## Ikut mengembangkan

Mulai dari [panduan berkontribusi](CONTRIBUTING.md) dan [arsitektur](docs/ARSITEKTUR.md). Jalankan `bun run check` sebelum mengirim perubahan.

## Lisensi

[AGPL-3.0](LICENSE). QwikTry boleh dipakai, diubah, dan dipasang siapa saja, termasuk untuk jasa berbayar. Jika kamu menjalankan versi yang sudah diubah sebagai layanan, kode perubahannya wajib dibuka untuk penggunanya.

QwikTry adalah proyek independen. Tidak berafiliasi dengan Kemendikdasmen, Pusmendik, atau SNPMB. Skornya adalah skor mentah latihan, bukan prediksi skor resmi.
