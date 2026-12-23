# Arsitektur

Next.js (App Router), React, Tailwind CSS, dan TypeScript, dijalankan dengan Bun.

## Susunan kode

| Folder | Isi |
| --- | --- |
| `app/` | Demo: `/`, `/peserta`, `/pengawas`, `/admin`. Versi sekolah: `/ujian` dan `/api/ujian` |
| `components/exam` | Layar peserta: masuk, mengerjakan, hasil |
| `components/monitor` | Papan pengawas |
| `components/admin` | Penyusun soal dan pembuatan sesi |
| `lib/` | Logika murni tanpa React: penilaian, waktu, token, impor |
| `lib/server/` | Database dan aturan ujian di server |
| `scripts/` | Membuka sesi dan uji internet putus |
| `lib/demo/` | Khusus demo: soal bawaan, peserta simulasi, penyimpanan browser |
| `tests/` | Tes untuk `lib/` |

## Istilah

- **Exam**: soal, teks bacaan, dan pengaturannya. Berisi satu atau lebih **Section** dengan timer masing-masing.
- **ExamSession**: satu pelaksanaan ujian dengan token, jadwal, dan daftar peserta. Menyimpan salinan Exam, jadi edit guru tidak mengubah ujian yang sedang berjalan.
- **Attempt**: pengerjaan satu peserta dalam satu sesi.

Tipe lengkapnya ada di `lib/types.ts`.

## Cara kerja demo

Semua data ada di `localStorage`. Komponen membacanya lewat `useDemo()` dan mengubahnya lewat fungsi di `lib/demo/store.ts`. Perubahan di satu tab sampai ke tab lain lewat event `storage`.

Peserta simulasi dihitung dari waktu, tidak disimpan. `simulateAttempts(session, now)` selalu memberi hasil yang sama untuk waktu yang sama.

**Batas demo:** kunci jawaban ada di browser dan waktu mengikuti jam perangkat. Keduanya bisa diakali, jadi jangan dipakai untuk ujian yang dinilai.

## Versi sekolah

```text
Gawai peserta ──┐
Pengawas      ──┼── HTTPS ── Next.js ── Postgres
Admin         ──┘           (satu server per sekolah)
```

Aktif jika `DATABASE_URL` diisi. Tanpa itu, situs berjalan sebagai demo. Sejauh ini baru layar peserta (`/ujian`) yang memakai server. Login, papan pengawas, dan penyusun soal menyusul.

| Berkas | Tugas |
| --- | --- |
| `lib/sync.ts` | Aturan menggabungkan kiriman gawai ke data server. Fungsi murni |
| `lib/exam-client.ts` | Klien di gawai: simpan, kirim, coba ulang, samakan jam. Tidak menyentuh browser langsung |
| `lib/browser-device.ts` | Penghubung klien ke localStorage, IndexedDB, dan `fetch` |
| `public/sw.js` | Membuka ulang halaman ujian tanpa internet |
| `lib/server/` | Database dan aturan ujian di server |

### Urutan masuk

1. `masuk` memeriksa nomor dan token. Belum ada yang dikunci, jadi salah ketik nomor tidak merugikan peserta lain.
2. `siapkan` mengunci nomor ke gawai itu dan mengunduh seluruh naskah **tanpa** kunci dan pembahasan. Halaman dan font ikut disimpan.
3. `mulai` baru menjalankan waktu, setelah semuanya terunduh.

Gawai dikenali dari kunci acak yang dibuatnya sendiri. Server hanya menyimpan hash-nya.

### Saat internet putus

- Setiap perubahan ditulis ke gawai dulu, lalu dikirim.
- Yang dikirim selalu **seluruh kemajuan** dengan nomor revisi, bukan satu per satu jawaban. Kiriman hilang, ganda, atau terbalik tidak merusak data, karena revisi terbesar yang menang.
- Jeda coba ulang diacak supaya satu kelas tidak menyerbu server bersamaan.
- Sisa waktu memakai jam server. Selisihnya diukur di setiap kiriman.

### Yang tidak dipercaya dari gawai

Server membuang jawaban yang bentuknya tidak cocok dengan soal, menolak perubahan di subtes yang sudah ditutup, dan membatasi waktu mulai subtes. Jawaban yang tiba lebih dari 30 detik setelah waktunya habis tetap diterima, tetapi soalnya dicatat di `late` untuk dinilai pengawas.

Peserta yang paham teknis masih bisa membaca naskah sebelum menekan mulai, dan memundurkan jam gawai saat internet putus. Yang kedua akan terlihat sebagai kiriman terlambat.

### Mencoba di komputer sendiri

```bash
docker run -d --name qwiktry-db -e POSTGRES_PASSWORD=rahasia -p 5432:5432 postgres:17
export DATABASE_URL=postgres://postgres:rahasia@localhost:5432/postgres
bun scripts/buka-sesi.ts ujian.qwiktry.json
bun dev
```

Perintah ketiga menampilkan token. Buka `/ujian`, lalu masuk dengan token itu. Berkas ujiannya didapat dari tombol **Ekspor** di halaman admin. Service worker hanya berjalan lewat HTTPS atau `localhost`.

## Gerak

Animasi harus menjawab "apa yang baru berubah?". Kalau tidak menjawab itu, jangan ditambahkan.

- Soal berikutnya masuk dari kanan, sebelumnya dari kiri, supaya arah pindahnya terasa.
- Bulatan terisi saat jawaban tercatat, di layar peserta dan di papan pengawas.
- Garis pemindai lewat sebelum nilai muncul.
- Semua di bawah satu detik, tidak ada yang berulang, dan timer tidak pernah berkedip agar peserta tidak panik.
- Semuanya mati jika pengguna memilih *reduce motion*.

Definisinya ada di `app/globals.css`.

## Browser

Tampilan memakai Tailwind CSS 4, yang butuh Chrome 111, Safari 16.4, atau Firefox 128 ke atas. HP yang lebih lama perlu memperbarui browsernya.
