import { Request, Response } from "express";
import { generateQr, verifyQr } from "../services/qr";
import { awardStamp, redeemReward } from "../services/loyalty";
import { badRequest } from "../utils/errors";

export async function generate(req: Request, res: Response) {
  const data = await generateQr(req.auth!.id, req.body?.offerId);
  res.json({ success: true, data });
}

export async function verify(req: Request, res: Response) {
  const data = await verifyQr(req, req.body.token, String(req.shopId));
  res.json({ success: true, data });
}

export async function award(req: Request, res: Response) {
  const idempotencyKey = String(req.header("Idempotency-Key") ?? "");
  if (!idempotencyKey) throw badRequest("Idempotency-Key header is required");
  const data = await awardStamp(req, { ...req.body, idempotencyKey });
  res.json({ success: true, data });
}

export async function redeem(req: Request, res: Response) {
  const idempotencyKey = String(req.header("Idempotency-Key") ?? "");
  if (!idempotencyKey) throw badRequest("Idempotency-Key header is required");
  const data = await redeemReward(req, { ...req.body, idempotencyKey });
  res.json({ success: true, data });
}
