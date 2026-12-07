#!/usr/bin/env bash
# Consistent SQLite snapshot + uploads archive, keeping 14 days.
set -euo pipefail
SHARED="${SHARED:-/var/www/tiles-informativ/shared}"
STAMP="$(date +%Y%m%d-%H%M)"
mkdir -p "$SHARED/backups"

sqlite3 "$SHARED/data/app.db" ".backup '$SHARED/backups/app-$STAMP.db'"
tar -czf "$SHARED/backups/uploads-$STAMP.tar.gz" -C "$SHARED" uploads

find "$SHARED/backups" -name 'app-*.db' -mtime +14 -delete
find "$SHARED/backups" -name 'uploads-*.tar.gz' -mtime +14 -delete
echo "$(date -Is) backup ok: $STAMP"
