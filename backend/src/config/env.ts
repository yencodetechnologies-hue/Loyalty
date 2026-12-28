import dotenv from "dotenv";
import path from "path";

dotenv.config({ path: path.resolve(process.cwd(), ".env") });

function required(name: string, fallback?: string): string {
  const value = process.env[name] ?? fallback;
  if (!value) {
    throw new Error(`Missing required environment variable ${name}`);
  }
  return value;
}

const configuredCorsOrigins = (process.env.CORS_ORIGINS ?? "http://localhost:5173")
  .split(",")
  .map((item) => item.trim())
  .filter(Boolean);
const corsOrigins = Array.from(new Set([
  ...configuredCorsOrigins,
  "https://loyalty-frontend.yencode.in",
]));

export const env = {
  nodeEnv: process.env.NODE_ENV ?? "development",
  isProd: (process.env.NODE_ENV ?? "development") === "production",
  isTest: process.env.NODE_ENV === "test",
  port: Number(process.env.PORT ?? 4000),
  appName: process.env.APP_NAME ?? "Loyalty Rewards",
  publicApiUrl: process.env.PUBLIC_API_URL ?? "http://localhost:4000",
  corsOrigins,
  mongoUri: process.env.MONGODB_URI ?? "mongodb://127.0.0.1:27018/loyalty?directConnection=true",
  jwtAccessSecret: required("JWT_ACCESS_SECRET", process.env.NODE_ENV === "production" ? undefined : "dev-access-secret-change-me"),
  jwtRefreshSecret: required("JWT_REFRESH_SECRET", process.env.NODE_ENV === "production" ? undefined : "dev-refresh-secret-change-me"),
  jwtAccessTtl: process.env.JWT_ACCESS_TTL ?? "15m",
  jwtRefreshTtlDays: Number(process.env.JWT_REFRESH_TTL_DAYS ?? 14),
  qrSecret: required("QR_SECRET", process.env.NODE_ENV === "production" ? undefined : "dev-qr-secret-change-me"),
  qrTtlSeconds: Number(process.env.QR_TTL_SECONDS ?? 60),
  scanTicketTtlSeconds: Number(process.env.SCAN_TICKET_TTL_SECONDS ?? 300),
  adminEmail: process.env.ADMIN_EMAIL ?? "admin@loyalty.local",
  adminPassword: process.env.ADMIN_PASSWORD ?? "Admin@12345",
  adminMobile: process.env.ADMIN_MOBILE ?? "9999999999",
  adminName: process.env.ADMIN_NAME ?? "Platform Admin",
  otpTtlSeconds: Number(process.env.OTP_TTL_SECONDS ?? 300),
  otpMaxAttempts: Number(process.env.OTP_MAX_ATTEMPTS ?? 5),
  otpDevEcho: process.env.OTP_DEV_ECHO === "true",
  smsProvider: process.env.SMS_PROVIDER ?? "console",
  msg91AuthKey: process.env.MSG91_AUTH_KEY ?? "",
  msg91TemplateId: process.env.MSG91_TEMPLATE_ID ?? "",
  msg91SenderId: process.env.MSG91_SENDER_ID ?? "",
  twilioAccountSid: process.env.TWILIO_ACCOUNT_SID ?? "",
  twilioAuthToken: process.env.TWILIO_AUTH_TOKEN ?? "",
  twilioFromNumber: process.env.TWILIO_FROM_NUMBER ?? "",
  twilioWhatsappFrom: process.env.TWILIO_WHATSAPP_FROM ?? "",
  resendApiKey: process.env.RESEND_API_KEY ?? "",
  contactEmailFrom: process.env.CONTACT_EMAIL_FROM ?? "",
  razorpayKeyId: process.env.RAZORPAY_KEY_ID ?? "",
  razorpayKeySecret: process.env.RAZORPAY_KEY_SECRET ?? "",
  razorpayWebhookSecret: process.env.RAZORPAY_WEBHOOK_SECRET ?? "",
  uploadDir: process.env.UPLOAD_DIR ?? "uploads",
  maxUploadBytes: Number(process.env.MAX_UPLOAD_BYTES ?? 2097152),
  stampDuplicateWindowSeconds: Number(process.env.STAMP_DUPLICATE_WINDOW_SECONDS ?? 20),
  maxPurchaseAmount: Number(process.env.MAX_PURCHASE_AMOUNT ?? 100000),
  firebaseProjectId: process.env.FIREBASE_PROJECT_ID ?? "",
  firebaseClientEmail: process.env.FIREBASE_CLIENT_EMAIL ?? "",
  firebasePrivateKey: (process.env.FIREBASE_PRIVATE_KEY ?? "").replace(/\\n/g, "\n"),
  seedDemo: process.env.SEED_DEMO === "true",
};

export function assertProductionSecrets(): void {
  if (!env.isProd) return;
  const missing: string[] = [];
  if (!process.env.JWT_ACCESS_SECRET) missing.push("JWT_ACCESS_SECRET");
  if (!process.env.JWT_REFRESH_SECRET) missing.push("JWT_REFRESH_SECRET");
  if (!process.env.QR_SECRET) missing.push("QR_SECRET");
  if (!process.env.MONGODB_URI) missing.push("MONGODB_URI");
  if (env.smsProvider === "console") missing.push("SMS_PROVIDER");
  if (env.smsProvider === "msg91" && (!env.msg91AuthKey || !env.msg91TemplateId)) {
    missing.push("MSG91_AUTH_KEY", "MSG91_TEMPLATE_ID");
  }
  if (env.smsProvider === "twilio" && (!env.twilioAccountSid || !env.twilioAuthToken || !env.twilioFromNumber)) {
    missing.push("TWILIO_ACCOUNT_SID", "TWILIO_AUTH_TOKEN", "TWILIO_FROM_NUMBER");
  }
  if (missing.length) {
    throw new Error(`Production configuration is incomplete: ${missing.join(", ")}`);
  }
}
