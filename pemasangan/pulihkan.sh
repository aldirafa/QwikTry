#!/usr/bin/env bash
# Kembalikan database dari berkas cadangan. Semua data sekarang diganti isi cadangan itu.
#   sudo bash pemasangan/pulihkan.sh cadangan/qwiktry-2027-01-15-010000.dump
set -euo pipefail
cd "$(dirname "$0")/.."
file="${1:-}"
[ -f "$file" ] || { echo 'Berkas cadangan tidak ditemukan. Lihat isi folder cadangan/.' >&2; exit 1; }
read -rp "Semua data sekarang akan diganti isi $file. Ketik PULIHKAN untuk lanjut: " jawab
[ "$jawab" = PULIHKAN ] || { echo 'Dibatalkan.'; exit 1; }

docker compose up --detach --wait db cadangan
# Simpan keadaan sekarang dulu, supaya pemulihan yang salah berkas masih bisa dibatalkan.
docker compose exec -T cadangan sh /cadangkan.sh
docker compose stop app
docker compose exec -T db psql --username=qwiktry --dbname=postgres --quiet --set=ON_ERROR_STOP=1 \
  --command='drop database qwiktry with (force)' --command='create database qwiktry'
docker compose exec -T db pg_restore --username=qwiktry --dbname=qwiktry --exit-on-error < "$file"
docker compose up --detach --wait
echo 'Data sudah dipulihkan.'
