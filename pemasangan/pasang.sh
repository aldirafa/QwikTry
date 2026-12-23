#!/usr/bin/env bash
# Pasang QwikTry di server Linux yang sudah punya Docker. Aman dijalankan ulang.
#   sudo bash pemasangan/pasang.sh ujian.sekolahku.sch.id
set -euo pipefail
cd "$(dirname "$0")/.."

gagal() { echo "$1" >&2; exit 1; }
docker compose version >/dev/null 2>&1 || gagal 'Docker belum terpasang. Ikuti https://docs.docker.com/engine/install/ lalu ulangi.'
docker info >/dev/null 2>&1 || gagal 'Docker tidak bisa dihubungi. Jalankan dengan sudo.'

acak() { od -An -N"$1" -tx1 /dev/urandom | tr -d ' \n'; }

if [ ! -f .env ]; then
  domain="${1:-}"
  [ -n "$domain" ] || read -rp 'Alamat web sekolah, misalnya ujian.sekolahku.sch.id: ' domain
  [[ "$domain" =~ ^[A-Za-z0-9.-]+$ ]] || gagal 'Tulis alamatnya saja, tanpa https:// dan tanpa garis miring.'
  (umask 077; printf 'DOMAIN=%s\nDB_PASSWORD=%s\nKODE_PEMASANGAN=%s\n' "$domain" "$(acak 24)" "$(acak 6)" > .env)
elif [ -n "${1:-}" ] && ! grep -qx "DOMAIN=$1" .env; then
  gagal 'Alamat di .env berbeda. Ubah baris DOMAIN di berkas .env, lalu jalankan lagi tanpa alamat.'
fi

mkdir -p cadangan
chmod 700 cadangan
docker compose up --detach --build --wait

nilai() { sed -n "s/^$1=//p" .env; }
cat <<SELESAI

QwikTry sudah berjalan.
  1. Buka https://$(nilai DOMAIN)/masuk
  2. Buat akun admin sekolah dengan kode pemasangan: $(nilai KODE_PEMASANGAN)

Siswa cukup membuka https://$(nilai DOMAIN)
SELESAI
