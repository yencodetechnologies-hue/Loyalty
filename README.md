# Loyalty Rewards

Multi-shop loyalty platform with a Super Admin dashboard, a Shop Owner dashboard, a customer Flutter app, and a shared Node.js API.

## Applications

- `backend` — Express, TypeScript, MongoDB, JWT, signed QR tokens
- `frontend` — React admin and shop dashboards
- `mobile` — Flutter customer app named Loyalty Rewards

## Local development

1. Start MongoDB as a single-node replica set:

```bash
docker compose up -d mongo mongo-init
```

MongoDB is published on host port `27018`.

2. Start the API:

```bash
cd backend
copy .env.example .env
npm install
npm run seed
npm run dev
```

On macOS or Linux, use `cp .env.example .env`.

3. Start the dashboards:

```bash
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173/admin/login` and `http://localhost:5173/shop/login`.

4. Run the customer app:

```bash
cd mobile
flutter pub get
flutter run --dart-define=API_BASE_URL=http://localhost:4000
```

Android emulators should use `http://10.0.2.2:4000`.

## Demo accounts

- Super Admin: `admin@loyalty.local` / `Admin@12345`
- Demo shop owner: `owner@freshjuice.local` / `Shop@12345`

When `OTP_DEV_ECHO=true` and `NODE_ENV` is not `production`, OTP responses include `devOtp` so local registration can be completed without an SMS gateway.

## Tests

```bash
cd backend
npm test
```

## Documentation

- [Setup guide](docs/SETUP_GUIDE.md)
- [API documentation](docs/API_DOCUMENTATION.md)
- [Database schema](docs/DATABASE_SCHEMA.md)
- [Deployment guide](docs/DEPLOYMENT_GUIDE.md)
