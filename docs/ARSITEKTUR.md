# Arsitektur

Next.js (App Router), React, Tailwind CSS, dan TypeScript, dijalankan dengan Bun.

## Susunan kode

| Folder | Isi |
| --- | --- |
| `app/` | Halaman: `/`, `/peserta`, `/pengawas`, `/admin` |
| `components/exam` | Layar peserta: masuk, mengerjakan, hasil |
| `components/monitor` | Papan pengawas |
| `components/admin` | Penyusun soal dan pembuatan sesi |
| `lib/` | Logika murni tanpa React: penilaian, waktu, token, impor |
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

## Rancangan tahap 2

```text
HP peserta  ──┐
Pengawas    ──┼── HTTPS ── Next.js ── Postgres
Admin       ──┘           (satu server per sekolah)
```

- `lib/demo/store.ts` diganti API server. Logika di `lib/` dipakai lagi di server untuk penilaian dan waktu.
- Soal dikirim ke HP **tanpa** kunci dan pembahasan.
- Seluruh soal dan gambar diunduh sebelum timer mulai. Service worker menjaga halaman tetap terbuka tanpa internet.
- Setiap jawaban ditulis ke HP dulu, lalu dikirim lewat antrean yang mencoba ulang. Pengiriman ganda aman karena setiap perubahan punya nomor urut.
- Papan pengawas mengambil data berkala setiap beberapa detik, tanpa WebSocket. Lebih sederhana dipasang dan lebih tahan jaringan sekolah.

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
