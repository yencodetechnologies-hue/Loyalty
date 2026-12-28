# Setup guide

## Requirements

- Node.js 22 or newer
- Docker, or MongoDB 7 running as a replica set
- Flutter 3.47 or newer for the mobile app

MongoDB transactions require a replica set. The included Compose file starts one.

## Environment variables

Copy `backend/.env.example` to `backend/.env`.

| Variable | Purpose |
| --- | --- |
| `NODE_ENV` | `development`, `test`, or `production` |
| `PORT` | API port, default `4000` |
| `APP_NAME` | Brand name returned by the API and used in messages |
| `PUBLIC_API_URL` | Public API origin |
| `CORS_ORIGINS` | Comma-separated browser origins |
| `MONGODB_URI` | MongoDB connection string. Local Compose uses `mongodb://127.0.0.1:27018/loyalty?directConnection=true` |
| `JWT_ACCESS_SECRET` | Access token signing secret |
| `JWT_REFRESH_SECRET` | Reserved refresh secret. Refresh tokens are random values stored as hashes |
| `JWT_ACCESS_TTL` | Access token lifetime, default `15m` |
| `JWT_REFRESH_TTL_DAYS` | Documented refresh lifetime |
| `QR_SECRET` | HMAC secret for QR tokens and scan tickets |
| `QR_TTL_SECONDS` | Default QR lifetime |
| `SCAN_TICKET_TTL_SECONDS` | Lifetime of the ticket issued after a successful scan |
| `ADMIN_EMAIL` | Seeded super admin email |
| `ADMIN_PASSWORD` | Seeded super admin password |
| `ADMIN_MOBILE` | Seeded super admin mobile |
| `ADMIN_NAME` | Seeded super admin name |
| `OTP_TTL_SECONDS` | OTP lifetime |
| `OTP_MAX_ATTEMPTS` | Failed OTP attempts allowed per challenge |
| `OTP_DEV_ECHO` | When `true` outside production, OTP responses include the code |
| `SMS_PROVIDER` | `console`, `msg91`, or `twilio` |
| `MSG91_AUTH_KEY` | MSG91 auth key |
| `MSG91_TEMPLATE_ID` | MSG91 template id |
| `MSG91_SENDER_ID` | MSG91 sender id |
| `TWILIO_ACCOUNT_SID` | Twilio account SID |
| `TWILIO_AUTH_TOKEN` | Twilio auth token |
| `TWILIO_FROM_NUMBER` | Twilio sender number |
| `TWILIO_WHATSAPP_FROM` | Twilio WhatsApp-enabled sender number, with country code |
| `RESEND_API_KEY` | Resend API key for automatic contact email delivery |
| `CONTACT_EMAIL_FROM` | Verified sender address for contact emails |
| `RAZORPAY_KEY_ID` | Razorpay public checkout key ID |
| `RAZORPAY_KEY_SECRET` | Server-only Razorpay API and checkout signature secret |
| `RAZORPAY_WEBHOOK_SECRET` | Server-only secret configured on the Razorpay webhook |
| `UPLOAD_DIR` | Local upload directory |
| `MAX_UPLOAD_BYTES` | Maximum image upload size |
| `STAMP_DUPLICATE_WINDOW_SECONDS` | Minimum gap between stamps for the same card |
| `MAX_PURCHASE_AMOUNT` | Maximum spend-offer purchase amount |
| `FIREBASE_PROJECT_ID` | Optional FCM project id |
| `FIREBASE_CLIENT_EMAIL` | Optional FCM client email |
| `FIREBASE_PRIVATE_KEY` | Optional FCM private key. Use `\n` for newlines |
| `SEED_DEMO` | When `true`, seeds Fresh Juice Center and its owner |

Frontend variables are listed in `frontend/.env.example`.

| Variable | Purpose |
| --- | --- |
| `VITE_APP_NAME` | Dashboard brand name |
| `VITE_API_URL` | Backend origin (for example `https://api.example.com`) or full API base URL ending in `/api`. Leave empty only when the frontend host proxies `/api` to the backend |
| `VITE_API_PROXY` | Backend origin used by the Vite proxy |

## SMS

The console provider logs OTP codes. Production startup fails when `SMS_PROVIDER=console`. Configure MSG91 or Twilio before deploying.

## Firebase

Push delivery is optional. Without Firebase credentials, notifications are stored and returned by the API. The Flutter app skips FCM registration when Firebase is not configured.

## Seed

`npm run seed` creates the super admin and default platform settings, and removes only the exact legacy seeded Starter/Growth/Scale plans. Create real plans from Admin → Settings. Demo shop data is created when `SEED_DEMO=true`.

## Subscriptions and payments

Configure Razorpay test keys in the backend environment first. Paid plans create a Razorpay monthly billing plan; the API key secret never goes to the browser. Set the Razorpay webhook URL to `https://your-api-domain/api/payments/razorpay/webhook`, add the same webhook secret as `RAZORPAY_WEBHOOK_SECRET`, and subscribe to `subscription.authenticated`, `subscription.activated`, `subscription.charged`, `subscription.pending`, `subscription.halted`, `subscription.cancelled`, `subscription.completed`, `subscription.expired`, and `subscription.resumed`. Test a full checkout and cancellation before switching the server-side keys to live mode.

Google Pay can appear through Razorpay UPI AutoPay when UPI AutoPay is enabled and approved for the merchant account. The payment options shown by Checkout depend on the merchant’s Razorpay account configuration.
