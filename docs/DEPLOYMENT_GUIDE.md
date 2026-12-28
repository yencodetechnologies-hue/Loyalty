# Deployment guide

This guide deploys the API and dashboards on an Ubuntu VPS with Nginx, PM2, MongoDB, and HTTPS.

## Server packages

```bash
sudo apt update
sudo apt install -y nginx certbot python3-certbot-nginx
curl -fsSL https://deb.nodesource.com/setup_22.x | sudo -E bash -
sudo apt install -y nodejs
sudo npm install -g pm2
```

Install MongoDB 7 and start it as a replica set:

```bash
sudo systemctl enable --now mongod
mongosh --eval 'rs.initiate()'
```

If MongoDB is already a standalone server, convert it to a single-node replica set before starting the API. Loyalty updates use transactions.

## Application files

Copy the repository to `/var/www/loyalty`.

```bash
cd /var/www/loyalty/backend
cp .env.example .env
```

Set production values:

- `NODE_ENV=production`
- Strong `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET`, and `QR_SECRET`
- `MONGODB_URI` for the replica set
- `CORS_ORIGINS` set to the dashboard origin
- `SMS_PROVIDER=msg91` or `SMS_PROVIDER=twilio`, plus the matching credentials
- `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, and a separate `RAZORPAY_WEBHOOK_SECRET`
- `OTP_DEV_ECHO=false`
- `SEED_DEMO=false`
- A unique `ADMIN_PASSWORD`

```bash
npm ci
npm run build
npm run seed
pm2 start dist/server.js --name loyalty-api
pm2 save
pm2 startup
```

To reset an existing Super Admin account without creating another one, set
`ADMIN_EMAIL` and `ADMIN_PASSWORD` in the production environment, then run this
once from the backend directory:

```bash
npm run admin:reset -- --confirm-production-reset
```

The command requires `NODE_ENV=production`, matches the existing account by
configured email or mobile, stores a bcrypt password hash, and clears existing
refresh tokens. It stops without changing anything if the configured email and
mobile identify different admin records or no existing admin is found.

Uploaded images are stored in `backend/uploads`. Keep that directory writable by the PM2 process.

## Frontend

If the dashboard and API use different domains, set `VITE_API_URL` to the backend origin (for example `https://api.example.com`) before building. The client adds `/api` automatically; a URL that already ends in `/api` is also accepted. If both use the same domain, configure the frontend host or reverse proxy to send `/api` and `/uploads` to the backend.

Set the backend `CORS_ORIGINS` to the exact dashboard origin, including `https://` and any custom port. Customer registration and password recovery send verification codes, so production must use a working `SMS_PROVIDER` and valid provider credentials. Keep `OTP_DEV_ECHO=false` in production.

For subscriptions, configure the Razorpay webhook at `https://loyalty-backend.yencode.in/api/payments/razorpay/webhook` (or your API domain), use the same webhook secret in `RAZORPAY_WEBHOOK_SECRET`, and enable the subscription events listed in the setup guide. Use Razorpay test keys for initial verification, then switch to live keys. Google Pay is offered through UPI AutoPay only when Razorpay has enabled it for the merchant account.

```bash
cd /var/www/loyalty/frontend
npm ci
npm run build
```

Serve `frontend/dist` with Nginx and proxy `/api` and `/uploads` to the API.

## Nginx

```nginx
server {
  listen 80;
  server_name loyalty.example.com;

  root /var/www/loyalty/frontend/dist;
  index index.html;

  location /api/ {
    proxy_pass http://127.0.0.1:4000;
    proxy_http_version 1.1;
    proxy_set_header Host $host;
    proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    proxy_set_header X-Forwarded-Proto $scheme;
  }

  location /uploads/ {
    proxy_pass http://127.0.0.1:4000;
  }

  location /socket.io/ {
    proxy_pass http://127.0.0.1:4000;
    proxy_http_version 1.1;
    proxy_set_header Upgrade $http_upgrade;
    proxy_set_header Connection "upgrade";
    proxy_set_header Host $host;
  }

  location / {
    try_files $uri /index.html;
  }
}
```

Enable HTTPS:

```bash
sudo certbot --nginx -d loyalty.example.com
```

## Mobile builds

Point release builds at the HTTPS API:

```bash
flutter build apk --dart-define=API_BASE_URL=https://loyalty.example.com
flutter build ios --dart-define=API_BASE_URL=https://loyalty.example.com
```

Add Firebase configuration files before enabling push notifications:

- `mobile/android/app/google-services.json`
- `mobile/ios/Runner/GoogleService-Info.plist`

## Docker option

`docker compose --profile full up -d` builds the API container. The backend still reads `backend/.env`. Set `MONGODB_URI` inside Compose to `mongodb://mongo:27017/loyalty?directConnection=true` if you use the bundled MongoDB service. The replica set must be initiated first with `docker compose up -d mongo mongo-init`.

## Operations

- Restart the API with `pm2 restart loyalty-api`
- Logs: `pm2 logs loyalty-api`
- Back up MongoDB with `mongodump`
- Rotate secrets by updating `.env` and restarting PM2. Existing access tokens become invalid when the access secret changes.
