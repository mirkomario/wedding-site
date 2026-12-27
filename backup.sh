#!/bin/sh
# Salva una copia del database in ./backup e tiene le ultime 30.
set -e
cd "$(dirname "$0")"
mkdir -p backup
file="backup/matrimonio-$(date +%Y%m%d-%H%M%S).sqlite"

docker compose exec -T api sh -c \
  'sqlite3 storage/app/database.sqlite ".backup /tmp/copia.sqlite" && cat /tmp/copia.sqlite && rm /tmp/copia.sqlite' > "$file.parziale"
mv "$file.parziale" "$file"
ls -1t backup/matrimonio-*.sqlite | tail -n +31 | xargs -r rm --
echo "Salvato $file"
