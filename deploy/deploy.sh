#!/usr/bin/env bash
# Pull, install, migrate, build and reload. Run from the app folder: bash deploy/deploy.sh
set -euo pipefail
cd "$(dirname "$0")/.."

echo "→ Backing up database before migrating"
bash deploy/backup.sh || echo "  (backup skipped)"

echo "→ Pulling latest code"
git pull --ff-only origin main

echo "→ Installing dependencies"
npm ci

echo "→ Applying database migrations"
npx prisma migrate deploy

echo "→ Syncing product catalogue (only when its version changed)"
npm run catalogue:sync

echo "→ Building"
npm run build

echo "→ Reloading app"
pm2 reload deploy/ecosystem.config.cjs --update-env
pm2 save

echo "✓ Deployed $(git rev-parse --short HEAD)"
