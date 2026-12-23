# QwikTry

Simulasi CBT sumber terbuka untuk latihan TKA dan SNBT dari gawai siswa: HP, tablet, atau laptop. Guru menempel soal, siswa masuk dengan token, dan pengawas memantau langsung. Tidak perlu lab komputer.

![Papan pengawas QwikTry, dengan bulatan jawaban tiap peserta yang terisi seperti lembar jawab komputer](docs/images/pengawas.png)

> **Status: demo.** Semua data tersimpan di browser yang dipakai, jadi belum bisa untuk ujian sungguhan di beberapa perangkat. Versi dengan database dan login guru ada di [tahap 2](docs/wiki/Rencana-dan-Keputusan.md).

## Yang sudah bisa dicoba

| Peran | Yang bisa dilakukan |
| --- | --- |
| **Peserta** | Masuk dengan nomor peserta dan token, menandai ragu-ragu, mengatur ukuran huruf, berpindah subtes dengan timer sendiri, melihat nilai dan pembahasan |
| **Pengawas** | Melihat progres tiap peserta per nomor, tahu siapa terputus atau keluar halaman, menambah waktu, mengunduh nilai (CSV) |
| **Admin** | Menulis soal dengan pratinjau langsung, menempel soal dari Word, mengatur bobot dan subtes, membuat token berjadwal |

Bentuk soalnya: pilihan ganda, pilihan ganda kompleks, benar/salah (labelnya bisa diganti), dan isian singkat. Rumus ditulis dengan LaTeX, misalnya `$x^2$`.

<img src="docs/images/peserta-hp.png" width="270" alt="Layar ujian di HP: teks bacaan di atas, soal di bawah, dengan pembatas yang bisa digeser">

Di HP, teks dan soal tetap terlihat bersama, atas dan bawah. Pembatasnya bisa digeser. Jika HP diputar mendatar, keduanya menjadi bersebelahan.

## Menjalankan

Butuh [Bun](https://bun.sh) 1.4 atau lebih baru.

```bash
bun install
bun dev
```

Buka <http://localhost:3000>. Untuk mencoba papan pengawas secara langsung, buka **Peserta** dan **Pengawas** di dua tab pada browser yang sama.

| Perintah | Fungsi |
| --- | --- |
| `bun run check` | Lint, pemeriksaan tipe, dan tes |
| `bun run build` | Build produksi |

Untuk memasang demo di Vercel, impor repo ini. Tidak ada variabel lingkungan yang perlu diisi.

## Dokumentasi

- [Panduan guru](docs/wiki/Panduan-Guru.md): menyusun soal, membuka sesi, dan mengawasi
- [Rencana dan keputusan](docs/wiki/Rencana-dan-Keputusan.md): tahap pengerjaan dan alasan di baliknya
- [Arsitektur](docs/ARSITEKTUR.md): susunan kode dan rancangan versi server
- [Berkontribusi](CONTRIBUTING.md)

## Lisensi

[AGPL-3.0](LICENSE). QwikTry boleh dipakai, diubah, dan dipasang siapa saja, termasuk untuk jasa berbayar. Jika kamu menjalankan versi yang sudah diubah sebagai layanan, kode perubahannya wajib dibuka untuk penggunanya.

QwikTry adalah proyek independen. Tidak berafiliasi dengan Kemendikdasmen, Pusmendik, atau SNPMB. Skor QwikTry adalah skor mentah latihan, bukan prediksi skor resmi.
