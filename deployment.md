# Dhangro — VPS / Hostinger Production Deployment

This guide deploys the existing Next.js + MongoDB Dhangro app to a VPS (Hostinger / Contabo / DigitalOcean / AWS Lightsail — anything Ubuntu 22.04+).

> Note: The project currently uses **MongoDB** (not PostgreSQL). If you need Postgres+Prisma, migration is a separate task. The Docker compose file at the repo root ships both Mongo and Redis for you.

---

## 1. DNS: Point your domain to the VPS

On your registrar (Hostinger / GoDaddy / Cloudflare):

```
Type  Host       Value              TTL
A     @          <VPS_PUBLIC_IP>    300
A     www        <VPS_PUBLIC_IP>    300
A     admin      <VPS_PUBLIC_IP>    300   # optional subdomain
CNAME *.dhangro  dhangro.com.       300   # wildcard for whitelabel
```

Wait 5-15 min for propagation. Verify with `dig dhangro.com`.

---

## 2. SSH into the VPS & prepare

```bash
ssh root@<VPS_PUBLIC_IP>
apt update && apt upgrade -y
apt install -y curl git nginx ufw build-essential unzip
```

---

## 3. Install Node.js LTS, Yarn, MongoDB, Redis, PM2

```bash
# Node.js 20 LTS
curl -fsSL https://deb.nodesource.com/setup_20.x | bash -
apt install -y nodejs
corepack enable
corepack prepare yarn@stable --activate

# MongoDB 7 (Ubuntu 22.04)
curl -fsSL https://pgp.mongodb.com/server-7.0.asc | gpg -o /usr/share/keyrings/mongodb-server-7.0.gpg --dearmor
echo "deb [ arch=amd64,arm64 signed-by=/usr/share/keyrings/mongodb-server-7.0.gpg ] https://repo.mongodb.org/apt/ubuntu jammy/mongodb-org/7.0 multiverse" | tee /etc/apt/sources.list.d/mongodb-org-7.0.list
apt update && apt install -y mongodb-org
systemctl enable --now mongod

# Redis (for queues later)
apt install -y redis-server
systemctl enable --now redis-server

# PM2 process manager
npm install -g pm2
```

---

## 4. Deploy the code

```bash
cd /opt
git clone <your-git-url> dhangro
cd dhangro
yarn install --frozen-lockfile
```

Create `/opt/dhangro/.env` (production):

```bash
cat > .env <<'EOF'
MONGO_URL=mongodb://127.0.0.1:27017
DB_NAME=dhangro_prod
NEXT_PUBLIC_BASE_URL=https://dhangro.com
CORS_ORIGINS=https://dhangro.com,https://*.dhangro.com
DHANGRO_MASTER_KEY=$(openssl rand -hex 32)
NODE_ENV=production
EOF
chmod 600 .env
```

Build & start:

```bash
yarn build
pm2 start yarn --name dhangro --interpreter bash -- start
pm2 save
pm2 startup   # follow the printed command
```

Sanity check: `curl http://127.0.0.1:3000/api/public/app`

---

## 5. Nginx reverse proxy

```bash
cat > /etc/nginx/sites-available/dhangro <<'EOF'
server {
    listen 80;
    server_name dhangro.com www.dhangro.com *.dhangro.com;

    client_max_body_size 25M;

    location / {
        proxy_pass http://127.0.0.1:3000;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";
        proxy_read_timeout 300;
    }
}
EOF
ln -s /etc/nginx/sites-available/dhangro /etc/nginx/sites-enabled/
rm -f /etc/nginx/sites-enabled/default
nginx -t && systemctl reload nginx
```

---

## 6. SSL (Let's Encrypt + wildcard for whitelabel)

```bash
apt install -y certbot python3-certbot-nginx

# Root + www
certbot --nginx -d dhangro.com -d www.dhangro.com --agree-tos -m info@dhangro.com --non-interactive

# Wildcard subdomain (requires DNS-01; example with Cloudflare)
apt install -y python3-certbot-dns-cloudflare
mkdir -p /root/.secrets/certbot
cat > /root/.secrets/certbot/cloudflare.ini <<EOF
dns_cloudflare_api_token = <YOUR_CF_API_TOKEN>
EOF
chmod 600 /root/.secrets/certbot/cloudflare.ini
certbot certonly --dns-cloudflare --dns-cloudflare-credentials /root/.secrets/certbot/cloudflare.ini -d "*.dhangro.com" -d dhangro.com --agree-tos -m info@dhangro.com --non-interactive

# Auto-renew via systemd timer (already enabled by certbot)
```

---

## 7. Firewall

```bash
ufw allow OpenSSH
ufw allow 'Nginx Full'
ufw --force enable
```

---

## 8. Cron jobs (reminders, backups)

```bash
crontab -e
```

```
# Nightly Mongo backup at 02:15 IST
15 20 * * * /opt/dhangro/scripts/backup.sh >> /var/log/dhangro-backup.log 2>&1

# Webinar reminder scheduler (every 5 min)
*/5 * * * * curl -s http://127.0.0.1:3000/api/cron/reminders -H "x-cron-secret: <secret>" >> /var/log/dhangro-reminders.log 2>&1
```

`/opt/dhangro/scripts/backup.sh`:

```bash
#!/usr/bin/env bash
STAMP=$(date +%Y%m%d_%H%M)
DIR=/var/backups/dhangro
mkdir -p $DIR
mongodump --uri="$(grep MONGO_URL /opt/dhangro/.env | cut -d= -f2)" --db=dhangro_prod --archive="$DIR/dhangro_$STAMP.archive.gz" --gzip
find $DIR -type f -mtime +14 -delete
```

---

## 9. Webhook URLs to register

- Facebook Lead Ads webhook: `https://dhangro.com/api/webhook/facebook` (verify token from Super Admin → Settings)
- GroMo callback (if any): to be configured inside GroMo dashboard using the URL supplied by Super Admin → GroMo tab
- Razorpay webhook (when enabled): `https://dhangro.com/api/webhook/razorpay`

---

## 10. Whitelabel subdomain / custom domain

### Subdomain (`client.dhangro.com`)
- Auto covered by the `*.dhangro.com` wildcard SSL.
- Nginx `server_name` already includes `*.dhangro.com`.
- The app reads the incoming `Host` header and can map it to a whitelabel record (Whitelabel table).

### Custom client domain (`clientdomain.com`)
1. Client points their A record to your VPS IP.
2. Add a Nginx server block for that domain (or use wildcard cert + SNI).
3. Issue SSL: `certbot --nginx -d clientdomain.com`.
4. Super Admin → Whitelabel → map that domain to the tenant record.

---

## 11. Log monitoring

```bash
pm2 logs dhangro           # runtime logs
tail -f /var/log/nginx/access.log
tail -f /var/log/nginx/error.log
journalctl -u mongod -f    # DB logs
```

Optional: install `htop`, `netdata` for metrics.

---

## 12. Quick production checklist

- [ ] Domain DNS pointing to VPS IP (A + wildcard)
- [ ] Node 20 + Mongo 7 + Redis + PM2 installed
- [ ] `.env` created with unique `DHANGRO_MASTER_KEY` (32-byte hex)
- [ ] `yarn build` succeeds
- [ ] PM2 running & saved (`pm2 save && pm2 startup`)
- [ ] Nginx reverse proxy configured
- [ ] SSL + wildcard SSL active
- [ ] Firewall (UFW) enabled
- [ ] Cron backups running
- [ ] Facebook / GroMo / Razorpay webhooks registered with production URLs
- [ ] Super Admin `admin@dhangro.com` password rotated from default
- [ ] Log rotation configured (`logrotate` default is fine)

Enjoy. — Team Dhangro / Lakshya Tax Consultancy Services India Private Limited
