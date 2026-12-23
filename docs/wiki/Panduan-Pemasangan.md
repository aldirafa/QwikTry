# Panduan pemasangan

Untuk teknisi yang memasang QwikTry di satu sekolah. Satu server untuk satu sekolah.

## Yang disiapkan

| Kebutuhan | Keterangan |
| --- | --- |
| VPS Linux | Minimal 2 GB RAM dan 20 GB disk. Pilih lokasi Jakarta atau Singapura |
| Alamat web | Misalnya `ujian.sekolahku.sch.id`. Arahkan DNS-nya (A record) ke alamat IP server |
| Port terbuka | 80 dan 443 |
| Docker | Ikuti [panduan resminya](https://docs.docker.com/engine/install/) |

Biaya VPS dan alamat web atas nama sekolah, supaya datanya tetap milik sekolah.

## Memasang

```bash
git clone https://github.com/aldirafa/QwikTry.git
```

```bash
cd QwikTry && sudo bash pemasangan/pasang.sh ujian.sekolahku.sch.id
```

Prosesnya beberapa menit. HTTPS diurus otomatis. Di akhir muncul **kode pemasangan** untuk membuat akun admin sekolah di `/masuk`.

Kata sandi database dan kode pemasangan ada di berkas `.env`. Jangan dibagikan atau diunggah.

## Setelah terpasang

1. Buka `/masuk`, lalu buat akun admin sekolah dengan kode pemasangan.
2. Di **Akun dan data**, isi nama sekolah dan lama penyimpanan data siswa. Bawaannya 6 bulan.
3. Buat akun untuk guru dan pengawas. Kata sandi sementaranya hanya tampil sekali.
4. Lakukan satu uji coba bersama beberapa siswa dengan HP mereka sendiri, sebelum ujian pertama.

## Pencadangan

Database dicadangkan setiap 24 jam ke folder `cadangan/`, dan disimpan 14 hari.

Berkas itu masih berada di server yang sama. **Salin secara rutin ke tempat lain**, karena kalau servernya rusak, cadangannya ikut hilang. Isinya data siswa, jadi simpan di tempat yang aksesnya terbatas dan hapus jika sudah lewat batas penyimpanan.

Untuk mengembalikan data:

```bash
sudo bash pemasangan/pulihkan.sh cadangan/NAMA-BERKAS.dump
```

## Memperbarui

Jangan dijalankan saat ada ujian. Database dicadangkan dulu secara otomatis.

```bash
sudo bash pemasangan/perbarui.sh
```

## Kalau ada masalah

| Masalah | Yang dilakukan |
| --- | --- |
| Admin lupa kata sandi | `sudo docker compose exec app node atur-sandi.cjs USERNAME` |
| Situs tidak bisa dibuka | `sudo docker compose ps`, lalu `sudo docker compose logs --tail 50` |
| HTTPS gagal | Pastikan alamat web sudah mengarah ke server ini, dan port 80 serta 443 terbuka |
| Server mati saat ujian | Peserta tetap bisa mengerjakan. Jawabannya terkirim saat server hidup lagi |
