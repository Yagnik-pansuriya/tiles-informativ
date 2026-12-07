# Server management (VPS)

How to run this site on a VPS **that already hosts another project**, without touching it.
Everything here is isolated: its own folder, its own port, its own PM2 process, its own nginx
server block, its own database file.

| Thing            | This project                               | Your existing project |
| ---------------- | ------------------------------------------ | --------------------- |
| App folder       | `/var/www/tiles-informativ/app`            | unchanged             |
| Data (DB, media) | `/var/www/tiles-informativ/shared`         | unchanged             |
| Port             | `127.0.0.1:3005` (only reachable by nginx) | unchanged             |
| PM2 process      | `tiles-informativ`                         | unchanged             |
| nginx            | `/etc/nginx/sites-available/tiles-informativ.conf` | unchanged     |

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
sudo mkdir -p /var/www/tiles-informativ/shared/{data,uploads,backups}
sudo chown -R $USER:$USER /var/www/tiles-informativ
cd /var/www/tiles-informativ
git clone https://github.com/Yagnik-pansuriya/tiles-informativ.git app
cd app
```

## 3. Environment file

```bash
cp .env.example .env
nano .env
```

Production values (use **absolute paths** so data lives outside the code folder and survives redeploys):

```dotenv
DATABASE_URL="file:/var/www/tiles-informativ/shared/data/app.db"
UPLOAD_DIR="/var/www/tiles-informativ/shared/uploads"
NEXT_PUBLIC_SITE_URL="https://your-domain.com"
AUTH_SECRET="<paste output of: openssl rand -base64 48>"
MAX_UPLOAD_MB=80
SEED_ADMIN_EMAIL="you@your-domain.com"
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
sudo cp deploy/nginx.conf /etc/nginx/sites-available/tiles-informativ.conf
sudo nano /etc/nginx/sites-available/tiles-informativ.conf   # replace your-domain.com
sudo ln -s /etc/nginx/sites-available/tiles-informativ.conf /etc/nginx/sites-enabled/
sudo nginx -t          # ALWAYS test before reloading — a bad file would affect your other site too
sudo systemctl reload nginx

# Free SSL certificate (adds the https server block automatically)
sudo certbot --nginx -d your-domain.com -d www.your-domain.com
```

Point the domain's DNS `A` record (and `www`) at the VPS IP before running certbot.

## 6. First login

Open `https://your-domain.com/admin`, sign in with `SEED_ADMIN_EMAIL` / `SEED_ADMIN_PASSWORD`,
then go to **My account → Change password** immediately. Remove `SEED_ADMIN_PASSWORD` from `.env` afterwards.

---

## Updating the site (each deploy)

```bash
cd /var/www/tiles-informativ/app
bash deploy/deploy.sh
```

The script pulls `main`, installs dependencies, applies new migrations, builds, and reloads PM2.
If the build fails, the running site keeps serving the previous build.

## Day-to-day commands

| Task                    | Command                                   |
| ----------------------- | ----------------------------------------- |
| Status                  | `pm2 status`                              |
| Live logs               | `pm2 logs tiles-informativ`               |
| Restart                 | `pm2 restart tiles-informativ`            |
| Stop                    | `pm2 stop tiles-informativ`               |
| Memory / CPU            | `pm2 monit`                               |
| nginx errors            | `sudo tail -f /var/log/nginx/tiles-informativ.error.log` |
| Open DB in browser GUI  | `npx prisma studio` (then SSH-tunnel port 5555) |

## Backups

`deploy/backup.sh` makes a consistent SQLite snapshot plus an archive of uploaded media and keeps 14 days.

```bash
chmod +x deploy/backup.sh
crontab -e
# daily at 03:15
15 3 * * * /var/www/tiles-informativ/app/deploy/backup.sh >> /var/www/tiles-informativ/shared/backups/backup.log 2>&1
```

Copy `/var/www/tiles-informativ/shared/backups` off the server regularly (e.g. `rsync` to another machine or object storage).

**Restore:**

```bash
pm2 stop tiles-informativ
cp shared/backups/app-YYYYMMDD-HHMM.db shared/data/app.db
tar -xzf shared/backups/uploads-YYYYMMDD-HHMM.tar.gz -C shared/
pm2 start tiles-informativ
```

## Forgot the admin password?

```bash
cd /var/www/tiles-informativ/app
node -e "require('bcryptjs').hash(process.argv[1],12).then(console.log)" 'NewPassw0rd!'
sqlite3 ../shared/data/app.db "UPDATE AdminUser SET passwordHash='<hash>', failedAttempts=0, lockedUntil=NULL, tokenVersion=tokenVersion+1 WHERE email='you@your-domain.com';"
```

## Important notes

- **Run one instance only** (`instances: 1` in the PM2 file). The page cache lives in memory and on
  disk per process; several instances would not see each other's admin updates.
- The app listens on `127.0.0.1` only — no firewall port needs opening; nginx is the only way in.
- Uploads are limited by `MAX_UPLOAD_MB` in `.env` **and** `client_max_body_size` in nginx. Keep them in sync.
- Moving to PostgreSQL later: see the comment at the top of `prisma/schema.prisma`.
