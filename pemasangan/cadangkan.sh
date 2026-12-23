#!/bin/sh
# Satu berkas per hari di folder cadangan/. Yang lebih tua dari 14 hari dihapus.
# Dijalankan di dalam container, bukan langsung.
set -eu
umask 077
file="/cadangan/qwiktry-$(date +%F-%H%M%S).dump"
# Jangan pernah menimpa cadangan yang sudah ada, karena bisa jadi itu yang sedang dipulihkan.
[ ! -e "$file" ] || { echo "Sudah ada: $file" >&2; exit 1; }
# Tulis ke berkas sementara dulu, supaya berkas yang terlihat selalu utuh.
if pg_dump --format=custom --file="$file.sementara"; then
  mv "$file.sementara" "$file"
  echo "Tersimpan: $(basename "$file")"
else
  rm -f "$file.sementara"
  echo 'Pencadangan GAGAL' >&2
  exit 1
fi
find /cadangan -name 'qwiktry-*.dump' -mtime +14 -delete
