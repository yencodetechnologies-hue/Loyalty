import { randomInt } from "crypto";
import { QrSession } from "../models/QrSession";
import { User } from "../models/User";
import { Shop } from "../models/Shop";
import { Offer } from "../models/Offer";
import { LoyaltyCard } from "../models/LoyaltyCard";
import { Reward } from "../models/Reward";
import { env } from "../config/env";
import { randomId, maskMobile } from "../utils/crypto";
import { badRequest, forbidden, notFound, unauthorized } from "../utils/errors";
import { signQrToken, signScanTicket, verifyQrToken } from "./tokens";
import { AdminSettings } from "../models/AdminSettings";
import { writeAudit } from "./audit";
import { assertCustomerActiveAtShop } from "./shopCustomerStatus";
import { Request } from "express";

export async function generateQr(customerId: string, offerId?: string) {
  const customer = await User.findById(customerId);
  if (!customer || customer.role !== "customer") throw forbidden("Only customers can generate a QR code");
  if (customer.status !== "active") throw forbidden("Customer account is not active");

  const settings = await AdminSettings.findOne({ key: "platform" });
  let shopTokenValidityMinutes: number | undefined;
  if (offerId) {
    const offer = await Offer.findById(offerId);
    const shop = offer ? await Shop.findById(offer.shopId) : null;
    if (!offer || !offerIsLive(offer) || shop?.status !== "active") {
      throw badRequest("This offer is not currently available");
    }
    shopTokenValidityMinutes = shop.settings?.qr?.tokenValidityMinutes;
  }

  const ttl = shopTokenValidityMinutes
    ? shopTokenValidityMinutes * 60
    : settings?.qrTtlSeconds || env.qrTtlSeconds;
  const jti = randomId();
  const alphabet = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ";
  let accessCode = "";
  do {
    accessCode = Array.from({ length: 10 }, () => alphabet[randomInt(alphabet.length)]).join("");
  } while (await QrSession.exists({ accessCode }));
  const expiresAt = new Date(Date.now() + ttl * 1000);
  await QrSession.create({
    jti,
    accessCode,
    customerId,
    offerId,
    expiresAt,
    consumed: false,
  });
  const token = signQrToken(customerId, jti, ttl);
  return { token, accessCode, expiresAt, expiresIn: ttl };
}

function offerIsLive(offer: { status: string; startDate: Date; expiryDate: Date }) {
  const now = Date.now();
  return offer.status === "active" && offer.startDate.getTime() <= now && offer.expiryDate.getTime() >= now;
}

export async function verifyQr(req: Request, input: { token?: string; accessCode?: string }, shopId: string) {
  let session;
  if (input.accessCode) {
    session = await QrSession.findOne({ accessCode: input.accessCode.toUpperCase() });
  } else if (input.token) {
    let decoded: { cid: string; jti: string };
    try {
      decoded = verifyQrToken(input.token);
    } catch {
      throw unauthorized("QR code is invalid or expired");
    }
    session = await QrSession.findOne({ jti: decoded.jti });
    if (session && String(session.customerId) !== decoded.cid) throw unauthorized("QR code is invalid");
  }
  if (!session) throw unauthorized("QR session not found");
  if (session.consumed) throw badRequest("QR code has already been used");
  if (session.expiresAt.getTime() < Date.now()) throw unauthorized("QR code has expired");
  const customer = await User.findById(session.customerId);
  if (!customer || customer.role !== "customer" || customer.status !== "active") {
    throw forbidden("Customer account is not active");
  }
  await assertCustomerActiveAtShop(String(customer._id), shopId);
  const shop = await Shop.findById(shopId);
  if (!shop || shop.status !== "active") throw forbidden("Shop is not active");

  const offers = await Offer.find({ shopId: shop._id, status: "active" });
  const shopSettings = shop.settings?.loyalty;
  const showRewardDetailsToStaff = shopSettings?.showRewardDetailsToStaff !== false;
  const liveOffers = offers.filter(
    (offer) =>
      offerIsLive(offer) &&
      (!session.offerId || String(offer._id) === String(session.offerId))
  );
  if (session.offerId && liveOffers.length === 0) {
    throw forbidden("This customer QR is for a different shop or an inactive offer");
  }

  const scanTicketJti = randomId();
  session.consumed = true;
  session.verifiedByShopId = shop._id;
  session.verifiedAt = new Date();
  session.scanTicketJti = scanTicketJti;
  await session.save();

  const cards = await LoyaltyCard.find({ customerId: customer._id, shopId: shop._id });
  const rewards = await Reward.find({ customerId: customer._id, shopId: shop._id, status: "available" });

  const scanTicket = signScanTicket({
    customerId: String(customer._id),
    shopId: String(shop._id),
    sessionId: String(session._id),
    jti: scanTicketJti,
  });

  await writeAudit(req, "qr.verify", "QrSession", String(session._id), { customerId: String(customer._id) }, String(shop._id));

  return {
    scanTicket,
    settings: {
      requirePurchaseConfirmation:
        shopSettings?.requirePurchaseConfirmation !== false,
      allowRewardRedemption:
        shopSettings?.allowRewardRedemption !== false,
      minimumPurchaseAmount:
        shopSettings?.minimumPurchaseAmount ?? 0,
    },
    customer: {
      id: String(customer._id),
      name: customer.privacySettings?.showNameToShops === false ? "Customer" : customer.name,
      mobile: maskMobile(customer.mobile ?? ""),
    },
    offers: liveOffers.map((offer) => {
      const card = cards.find((item) => String(item.offerId) === String(offer._id));
      const availableReward = rewards.find((item) => String(item.offerId) === String(offer._id));
      const current = offer.rewardType === "spend" ? card?.spendProgress ?? 0 : card?.currentStamps ?? 0;
      const required = offer.rewardType === "spend" ? offer.spendThreshold : offer.requiredStamps;
      return {
        id: String(offer._id),
        title: offer.title,
        rewardType: offer.rewardType,
        rewardDescription: showRewardDetailsToStaff
          ? offer.rewardDescription
          : "",
        required,
        current,
        remaining: Math.max(0, required - current),
        cycle: card?.cycle ?? 1,
        cardStatus: card?.status ?? "active",
        rewardAvailable: Boolean(availableReward),
        rewardId: availableReward ? String(availableReward._id) : null,
        expiryDate: offer.expiryDate,
      };
    }),
  };
}

export async function loadVerifiedSession(sessionId: string, shopId: string, ticketJti: string) {
  const session = await QrSession.findById(sessionId);
  if (!session || !session.consumed) throw badRequest("Scan session is not valid");
  if (String(session.verifiedByShopId) !== String(shopId)) throw forbidden("Scan session belongs to another shop");
  if (session.scanTicketJti !== ticketJti) throw unauthorized("Scan ticket is not valid");
  return session;
}
