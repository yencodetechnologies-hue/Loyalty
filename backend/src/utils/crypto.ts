import crypto from "crypto";

export function sha256(value: string): string {
  return crypto.createHash("sha256").update(value).digest("hex");
}

export function randomToken(bytes = 32): string {
  return crypto.randomBytes(bytes).toString("hex");
}

export function randomId(): string {
  return crypto.randomUUID();
}

export function hmacSign(secret: string, value: string): string {
  return crypto.createHmac("sha256", secret).update(value).digest("base64url");
}

export function timingSafeEqual(a: string, b: string): boolean {
  const left = Buffer.from(a);
  const right = Buffer.from(b);
  if (left.length !== right.length) return false;
  return crypto.timingSafeEqual(left, right);
}

export function maskMobile(mobile: string): string {
  if (!mobile || mobile.length < 4) return "****";
  return `${"*".repeat(Math.max(0, mobile.length - 4))}${mobile.slice(-4)}`;
}

export function normalizeMobile(mobile: string): string {
  return mobile.replace(/[^\d+]/g, "").replace(/^\+91/, "").replace(/^91(?=\d{10}$)/, "");
}
