#!/usr/bin/env bash
# One-shot VPS setup for Selloza Sanitaryware (Ubuntu/Debian). Run as root or a sudo user:
#
#   bash deploy/setup.sh                       # free domain: <your-ip>.sslip.io (auto-detected)
#   bash deploy/setup.sh sellozasanitaryware.com   # real domain later
#
# Safe to re-run. Does not touch other sites already on nginx.
set -euo pipefail
cd "$(dirname "$0")/.."
APP_DIR="$(pwd)"
BASE="${BASE:-/var/www/selloza}"
SHARED="$BASE/shared"
PORT=3005

# Works as root (typical fresh VPS) or as a normal sudo user.
USER="${USER:-$(id -un)}"; HOME="${HOME:-$(getent passwd "$USER" | cut -d: -f6)}"
if [ "$(id -u)" -eq 0 ]; then sudo() { [ "${1:-}" = "-E" ] && shift; "$@"; }; fi

# --- Domain: argument, or free <ip>.sslip.io -------------------------------------------------
if [ "${1:-}" != "" ]; then
  DOMAIN="$1"
  NAMES="$DOMAIN www.$DOMAIN"
  CERT_ARGS="-d $DOMAIN -d www.$DOMAIN"
else
  IP="$(curl -4fsS https://api.ipify.org)"
  DOMAIN="${IP//./-}.sslip.io"
  NAMES="$DOMAIN"
  CERT_ARGS="-d $DOMAIN"
fi
echo "→ Domain: $DOMAIN"

if ss -ltn | grep -q ":$PORT "; then
  pm2 describe selloza >/dev/null 2>&1 || { echo "Port $PORT is used by something else. Edit PORT here, deploy/ecosystem.config.cjs and nginx.conf."; exit 1; }
fi

echo "→ System packages"
sudo apt-get update -y
sudo apt-get install -y nginx sqlite3 curl git certbot python3-certbot-nginx
if ! command -v node >/dev/null || [ "$(node -p 'process.versions.node.split(".")[0]')" -lt 20 ]; then
  curl -fsSL https://deb.nodesource.com/setup_22.x | sudo -E bash -
  sudo apt-get install -y nodejs
fi
command -v pm2 >/dev/null || sudo npm i -g pm2

# Builds need ~2 GB RAM: add swap on small servers
if [ "$(free -m | awk '/^Mem:/{print $2}')" -lt 3000 ] && ! swapon --show | grep -q swapfile; then
  echo "→ Adding 2 GB swap"
  sudo fallocate -l 2G /swapfile && sudo chmod 600 /swapfile && sudo mkswap /swapfile && sudo swapon /swapfile
  echo '/swapfile none swap sw 0 0' | sudo tee -a /etc/fstab >/dev/null
fi

echo "→ Folders"
sudo mkdir -p "$SHARED"/{data,uploads,backups}
sudo chown -R "$USER:$USER" "$BASE"

echo "→ .env"
if [ ! -f .env ]; then
  ADMIN_PASS="$(openssl rand -base64 12 | tr -d '/+=' | cut -c1-14)Aa1!"
  cat > .env <<ENV
DATABASE_URL="file:$SHARED/data/app.db"
UPLOAD_DIR="$SHARED/uploads"
NEXT_PUBLIC_SITE_URL="https://$DOMAIN"
AUTH_SECRET="$(openssl rand -base64 48 | tr -d '\n')"
MAX_UPLOAD_MB=80
SEED_ADMIN_EMAIL="admin@sellozasanitaryware.com"
SEED_ADMIN_PASSWORD="$ADMIN_PASS"
SEED_ADMIN_NAME="Selloza Admin"
ENV
  chmod 600 .env
  echo "  Admin login → admin@sellozasanitaryware.com / $ADMIN_PASS   (SAVE THIS, change it after first login)"
else
  # Re-run with a new domain: only update the public URL
  sed -i "s#^NEXT_PUBLIC_SITE_URL=.*#NEXT_PUBLIC_SITE_URL=\"https://$DOMAIN\"#" .env
  echo "  .env exists — only NEXT_PUBLIC_SITE_URL updated"
fi

echo "→ Install, migrate, seed, build"
npm ci
npm run setup
npm run build

echo "→ Start with PM2"
pm2 startOrReload deploy/ecosystem.config.cjs --update-env
pm2 save
sudo env PATH="$PATH" pm2 startup systemd -u "$USER" --hp "$HOME" >/dev/null || true

echo "→ nginx"
sed "s#__SERVER_NAMES__#$NAMES#" deploy/nginx.conf | sudo tee /etc/nginx/sites-available/selloza.conf >/dev/null
sudo ln -sf /etc/nginx/sites-available/selloza.conf /etc/nginx/sites-enabled/selloza.conf
sudo nginx -t
sudo systemctl reload nginx

echo "→ HTTPS (Let's Encrypt)"
sudo certbot --nginx $CERT_ARGS --non-interactive --agree-tos --register-unsafely-without-email --redirect \
  || echo "  certbot failed — site works on http://$DOMAIN ; fix DNS/ports 80+443 and re-run this script."

echo
echo "✓ Done →  https://$DOMAIN        Admin → https://$DOMAIN/admin"
