# Server management (VPS) — Selloza Sanitaryware

## Quick start (recommended): free domain now, real domains later

Until `sellozasanitaryware.com` / `.in` are pointed at the server, the site uses a **free domain
`<server-ip>.sslip.io`** (e.g. `203-0-113-10.sslip.io`). It resolves to your VPS automatically — no
registration, no DNS — and gets a real HTTPS certificate from Let's Encrypt.

```bash
ssh youruser@YOUR_VPS_IP                         # a sudo user, not root
sudo mkdir -p /var/www/selloza && sudo chown $USER:$USER /var/www/selloza
cd /var/www/selloza
git clone https://github.com/Yagnik-pansuriya/tiles-informativ.git app
cd app
bash deploy/setup.sh                             # installs everything, builds, starts, enables HTTPS
```

The script prints the site URL and a generated admin password at the end. Open `https://<ip>.sslip.io/admin`,
log in, then **My account → Change password**. Then set the logo, address, phone and email in
**Admin → Brand & theme / Contact**. Requirement: ports 80 and 443 open in the VPS firewall/provider panel.

### Switching to the real domains (after development is complete)

1. At your domain registrar, create DNS records for **both** domains, pointing to the VPS IP:
   `A  @  → YOUR_VPS_IP` and `A  www → YOUR_VPS_IP` (for `sellozasanitaryware.com` and for `sellozasanitaryware.in`).
2. Wait until `nslookup sellozasanitaryware.com` shows your IP (minutes to a few hours).
3. On the server:
   ```bash
   cd /var/www/selloza/app
   bash deploy/setup.sh sellozasanitaryware.com   # re-run: updates site URL, nginx and certificate for .com + www
   sudo cp deploy/nginx-live-domains.conf /etc/nginx/sites-available/selloza-redirects.conf
   sudo ln -sf /etc/nginx/sites-available/selloza-redirects.conf /etc/nginx/sites-enabled/
   sudo nginx -t && sudo systemctl reload nginx
   sudo certbot --nginx -d sellozasanitaryware.com -d www.sellozasanitaryware.com -d sellozasanitaryware.in -d www.sellozasanitaryware.in
   pm2 restart selloza --update-env
   ```
   Result: `.com` is the main site; `.in`, `www.*` redirect to `https://sellozasanitaryware.com`.
   Re-running setup is safe: your database, uploads and admin edits are kept (the seed never overwrites them).
4. Optionally: in **Admin → SEO** set Google/Bing verification, and submit `https://sellozasanitaryware.com/sitemap.xml` in Search Console.

The detailed manual steps that `setup.sh` automates are below, for reference or troubleshooting.

---

How to run this site on a VPS **that already hosts another project**, without touching it.
Everything here is isolated: its own folder, its own port, its own PM2 process, its own nginx
server block, its own database file.

| Thing            | This project                               | Your existing project |
| ---------------- | ------------------------------------------ | --------------------- |
| App folder       | `/var/www/selloza/app`            | unchanged             |
| Data (DB, media) | `/var/www/selloza/shared`         | unchanged             |
| Port             | `127.0.0.1:3005` (only reachable by nginx) | unchanged             |
| PM2 process      | `selloza`                         | unchanged             |
| nginx            | `/etc/nginx/sites-available/selloza.conf` | unchanged     |

> Before you start, check that port 3005 is free: `sudo ss -ltnp | grep 3005` (no output = free).
> If it is taken, pick another port and use it everywhere below (`PORT` in `deploy/ecosystem.config.cjs` and `proxy_pass` in the nginx file).

---

## 1. One-time server setup

```bash
# Node.js 22 (skip if `node -v` already shows v20.9+ — check what your other project needs first)
# If your other project needs a different Node version, install nvm and use it per project:
#   curl -o- https://raw.githubusercontent.com/nvm-sh/nvm/v0.40.1/install.sh | bash
#   nvm install 22
node -v

# PM2 (process manager) — skip if your other project already uses it
sudo npm i -g pm2

# sqlite3 CLI for backups
sudo apt-get update && sudo apt-get install -y sqlite3

# Builds need ~2 GB RAM. On a small VPS add swap once:
#   sudo fallocate -l 2G /swapfile && sudo chmod 600 /swapfile && sudo mkswap /swapfile && sudo swapon /swapfile
#   echo '/swapfile none swap sw 0 0' | sudo tee -a /etc/fstab
```

## 2. Folders and code

```bash
sudo mkdir -p /var/www/selloza/shared/{data,uploads,backups}
sudo chown -R $USER:$USER /var/www/selloza
cd /var/www/selloza
git clone https://github.com/Yagnik-pansuriya/tiles-informativ.git app   # repo name can stay as is
cd app
```

## 3. Environment file

```bash
cp .env.example .env
nano .env
```

Production values (use **absolute paths** so data lives outside the code folder and survives redeploys):

```dotenv
DATABASE_URL="file:/var/www/selloza/shared/data/app.db"
UPLOAD_DIR="/var/www/selloza/shared/uploads"
NEXT_PUBLIC_SITE_URL="https://sellozasanitaryware.com"
AUTH_SECRET="<paste output of: openssl rand -base64 48>"
MAX_UPLOAD_MB=80
SEED_ADMIN_EMAIL="admin@sellozasanitaryware.com"
SEED_ADMIN_PASSWORD="<a strong temporary password>"
SEED_ADMIN_NAME="Your Name"
```

`chmod 600 .env` so only your user can read it.

## 4. Install, migrate, seed, build, start

```bash
npm ci
npm run setup        # prisma generate + migrate deploy + seed (mock data + first admin)
npm run build
pm2 start deploy/ecosystem.config.cjs
pm2 save
pm2 startup          # run the command it prints once, so PM2 restarts after a reboot
```

Check it: `curl -I http://127.0.0.1:3005` → `HTTP/1.1 200 OK`.

> `npm run setup` only creates the admin user if there are no admins yet, and never overwrites
> settings you changed in the admin panel. It does upsert the mock products — once you have real
> content, don't run it again (use `npm run db:deploy` for migrations).

## 5. nginx + HTTPS

```bash
sudo cp deploy/nginx.conf /etc/nginx/sites-available/selloza.conf
sudo nano /etc/nginx/sites-available/selloza.conf   # replace __SERVER_NAMES__ (setup.sh does this for you)
sudo ln -s /etc/nginx/sites-available/selloza.conf /etc/nginx/sites-enabled/
sudo nginx -t          # ALWAYS test before reloading — a bad file would affect your other site too
sudo systemctl reload nginx

# Free SSL certificate (adds the https server block automatically)
sudo certbot --nginx -d sellozasanitaryware.com -d www.sellozasanitaryware.com
```

Point the domain's DNS `A` record (and `www`) at the VPS IP before running certbot.

## 6. First login

Open `https://sellozasanitaryware.com/admin`, sign in with `SEED_ADMIN_EMAIL` / `SEED_ADMIN_PASSWORD`,
then go to **My account → Change password** immediately. Remove `SEED_ADMIN_PASSWORD` from `.env` afterwards.

---

## Updating the site (each deploy)

```bash
cd /var/www/selloza/app
bash deploy/deploy.sh
```

The script pulls `main`, installs dependencies, applies new migrations, builds, and reloads PM2.
If the build fails, the running site keeps serving the previous build.

## Day-to-day commands

| Task                    | Command                                   |
| ----------------------- | ----------------------------------------- |
| Status                  | `pm2 status`                              |
| Live logs               | `pm2 logs selloza`               |
| Restart                 | `pm2 restart selloza`            |
| Stop                    | `pm2 stop selloza`               |
| Memory / CPU            | `pm2 monit`                               |
| nginx errors            | `sudo tail -f /var/log/nginx/selloza.error.log` |
| Open DB in browser GUI  | `npx prisma studio` (then SSH-tunnel port 5555) |

## Backups

`deploy/backup.sh` makes a consistent SQLite snapshot plus an archive of uploaded media and keeps 14 days.

```bash
chmod +x deploy/backup.sh
crontab -e
# daily at 03:15
15 3 * * * /var/www/selloza/app/deploy/backup.sh >> /var/www/selloza/shared/backups/backup.log 2>&1
```

Copy `/var/www/selloza/shared/backups` off the server regularly (e.g. `rsync` to another machine or object storage).

**Restore:**

```bash
pm2 stop selloza
cp shared/backups/app-YYYYMMDD-HHMM.db shared/data/app.db
tar -xzf shared/backups/uploads-YYYYMMDD-HHMM.tar.gz -C shared/
pm2 start selloza
```

## Forgot the admin password?

```bash
cd /var/www/selloza/app
node -e "require('bcryptjs').hash(process.argv[1],12).then(console.log)" 'NewPassw0rd!'
sqlite3 ../shared/data/app.db "UPDATE AdminUser SET passwordHash='<hash>', failedAttempts=0, lockedUntil=NULL, tokenVersion=tokenVersion+1 WHERE email='admin@sellozasanitaryware.com';"
```

## Important notes

- **Run one instance only** (`instances: 1` in the PM2 file). The page cache lives in memory and on
  disk per process; several instances would not see each other's admin updates.
- The app listens on `127.0.0.1` only — no firewall port needs opening; nginx is the only way in.
- Uploads are limited by `MAX_UPLOAD_MB` in `.env` **and** `client_max_body_size` in nginx. Keep them in sync.
- Moving to PostgreSQL later: see the comment at the top of `prisma/schema.prisma`.
