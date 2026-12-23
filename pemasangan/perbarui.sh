#!/usr/bin/env bash
# Ambil versi terbaru. Database dicadangkan dulu. Jangan dijalankan saat ada ujian.
set -euo pipefail
cd "$(dirname "$0")/.."
docker compose exec -T cadangan sh /cadangkan.sh
git pull --ff-only
docker compose up --detach --build --wait
docker image prune --force >/dev/null
echo 'QwikTry sudah diperbarui.'
