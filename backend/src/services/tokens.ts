import jwt from "jsonwebtoken";
import { env } from "../config/env";
import { sha256, randomToken } from "../utils/crypto";
import { HydratedDocument } from "mongoose";
import { User, IUser } from "../models/User";
import { unauthorized } from "../utils/errors";

export interface AccessPayload {
  sub: string;
  role: IUser["role"];
  shopId?: string;
  status: string;
}

export function signAccessToken(user: IUser): string {
  const payload: AccessPayload = {
    sub: String(user._id),
    role: user.role,
    shopId: user.shopId ? String(user.shopId) : undefined,
    status: user.status,
  };
  return jwt.sign(payload, env.jwtAccessSecret, { expiresIn: env.jwtAccessTtl } as jwt.SignOptions);
}

export function verifyAccessToken(token: string): AccessPayload {
  return jwt.verify(token, env.jwtAccessSecret) as AccessPayload;
}

export async function issueRefreshToken(user: HydratedDocument<IUser>): Promise<string> {
  const token = randomToken(48);
  const hash = sha256(token);
  user.refreshTokenHashes = [...(user.refreshTokenHashes ?? []).slice(-4), hash];
  await user.save();
  return token;
}

export async function rotateRefreshToken(refreshToken: string) {
  const hash = sha256(refreshToken);
  const user = await User.findOne({ refreshTokenHashes: hash });
  if (!user) throw unauthorized("Invalid refresh token");
  if (user.status === "inactive") throw unauthorized("Account is inactive");
  user.refreshTokenHashes = user.refreshTokenHashes.filter((item) => item !== hash);
  const next = await issueRefreshToken(user);
  return { user, refreshToken: next, accessToken: signAccessToken(user) };
}

export async function revokeRefreshToken(userId: string, refreshToken?: string) {
  const user = await User.findById(userId);
  if (!user) return;
  if (refreshToken) {
    const hash = sha256(refreshToken);
    user.refreshTokenHashes = user.refreshTokenHashes.filter((item) => item !== hash);
  } else {
    user.refreshTokenHashes = [];
  }
  await user.save();
}

export function signQrToken(customerId: string, jti: string, ttlSeconds: number): string {
  return jwt.sign({ cid: customerId, jti, typ: "qr" }, env.qrSecret, {
    expiresIn: ttlSeconds,
    audience: "loyalty-qr",
  });
}

export function verifyQrToken(token: string): { cid: string; jti: string } {
  const payload = jwt.verify(token, env.qrSecret, { audience: "loyalty-qr" }) as {
    cid: string;
    jti: string;
    typ: string;
  };
  if (payload.typ !== "qr") throw unauthorized("Invalid QR token");
  return { cid: payload.cid, jti: payload.jti };
}

export function signScanTicket(input: {
  customerId: string;
  shopId: string;
  sessionId: string;
  jti: string;
}): string {
  return jwt.sign({ ...input, typ: "scan" }, env.qrSecret, {
    expiresIn: env.scanTicketTtlSeconds,
    audience: "loyalty-scan",
  });
}

export function verifyScanTicket(token: string): {
  customerId: string;
  shopId: string;
  sessionId: string;
  jti: string;
} {
  const payload = jwt.verify(token, env.qrSecret, { audience: "loyalty-scan" }) as {
    customerId: string;
    shopId: string;
    sessionId: string;
    jti: string;
    typ: string;
  };
  if (payload.typ !== "scan") throw unauthorized("Invalid scan ticket");
  return payload;
}
