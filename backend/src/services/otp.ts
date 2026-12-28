import bcrypt from "bcryptjs";
import crypto from "crypto";
import { env } from "../config/env";
import { OtpChallenge } from "../models/OtpChallenge";
import { badRequest } from "../utils/errors";
import { getSmsProvider } from "./sms";

const sendWindowMs = 10 * 60 * 1000;
const maxSendsPerWindow = 5;
export type OtpPurpose = "login" | "register" | "change_mobile" | "password_reset";

export async function createOtp(mobile: string, purpose: OtpPurpose, userId?: string) {
  const since = new Date(Date.now() - sendWindowMs);
  const recent = await OtpChallenge.countDocuments({ mobile, purpose, createdAt: { $gte: since } });
  if (recent >= maxSendsPerWindow) {
    throw badRequest("Too many OTP requests. Try again later.");
  }

  const code = String(crypto.randomInt(100000, 999999));
  const codeHash = await bcrypt.hash(code, 8);
  await OtpChallenge.create({
    mobile,
    purpose,
    codeHash,
    expiresAt: new Date(Date.now() + env.otpTtlSeconds * 1000),
    userId,
  });
  await getSmsProvider().sendOtp(mobile, code);
  const echo = !env.isProd && env.otpDevEcho;
  return { expiresIn: env.otpTtlSeconds, ...(echo ? { devOtp: code } : {}) };
}

export async function verifyOtp(mobile: string, purpose: OtpPurpose, otp: string) {
  const challenge = await OtpChallenge.findOne({ mobile, purpose, consumed: false }).sort({ createdAt: -1 });
  if (!challenge) throw badRequest("No OTP request found");
  if (challenge.expiresAt.getTime() < Date.now()) throw badRequest("OTP has expired");
  if (challenge.attempts >= env.otpMaxAttempts) throw badRequest("Too many invalid OTP attempts");
  const ok = await bcrypt.compare(otp, challenge.codeHash);
  challenge.attempts += 1;
  if (!ok) {
    await challenge.save();
    throw badRequest("Invalid OTP");
  }
  challenge.consumed = true;
  await challenge.save();
  return challenge;
}
