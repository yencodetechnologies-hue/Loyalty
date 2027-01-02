
import mongoose from "mongoose";
import { Request } from "express";
import { Offer } from "../models/Offer";
import { LoyaltyCard } from "../models/LoyaltyCard";
import { LoyaltyTransaction } from "../models/LoyaltyTransaction";
import { Reward } from "../models/Reward";
import { RewardRedemption } from "../models/RewardRedemption";
import { User } from "../models/User";
import { Shop } from "../models/Shop";
import { env } from "../config/env";
import { randomId } from "../utils/crypto";
import { badRequest, conflict, forbidden, notFound } from "../utils/errors";
import { verifyScanTicket } from "./tokens";
import { loadVerifiedSession } from "./qr";
import {
  notifyUser,
  notifyShopOwner,
  emitRealtime,
} from "./notifications";
import { writeAudit } from "./audit";
import { assertCustomerActiveAtShop } from "./shopCustomerStatus";

function liveOffer(offer: {
  status: string;
  startDate: Date;
  expiryDate: Date;
}) {
  const now = Date.now();

  return (
    offer.status === "active" &&
    offer.startDate.getTime() <= now &&
    offer.expiryDate.getTime() >= now
  );
}

async function presentCard(cardId: string) {
  const card = await LoyaltyCard.findById(cardId)
    .populate("offerId")
    .populate("shopId");

  if (!card) return null;

  const offer = card.offerId as unknown as {
    title: string;
    rewardType: string;
    requiredStamps: number;
    spendThreshold: number;
    rewardDescription: string;
    expiryDate: Date;
    _id: mongoose.Types.ObjectId;
  };

  const shop = card.shopId as unknown as {
    name: string;
    _id: mongoose.Types.ObjectId;
    settings?: {
      loyalty?: {
        showRewardDetailsToStaff?: boolean;
      };
    };
  };

  const reward = await Reward.findOne({
    cardId: card._id,
    status: "available",
  });

  const required =
    offer.rewardType === "spend"
      ? offer.spendThreshold
      : offer.requiredStamps;

  const current =
    offer.rewardType === "spend"
      ? card.spendProgress
      : card.currentStamps;

  return {
    id: String(card._id),
    shopId: String(shop._id),
    shopName: shop.name,
    offerId: String(offer._id),
    offerTitle: offer.title,
    rewardType: offer.rewardType,
    rewardDescription:
      shop.settings?.loyalty?.showRewardDetailsToStaff === false
        ? ""
        : offer.rewardDescription,
    currentStamps: card.currentStamps,
    spendProgress: card.spendProgress,
    required,
    current,
    remaining: Math.max(0, required - current),
    cycle: card.cycle,
    status: card.status,
    rewardAvailable: Boolean(reward),
    rewardId: reward ? String(reward._id) : null,
    expiryDate: offer.expiryDate,
  };
}

export async function awardStamp(
  req: Request,
  input: {
    scanTicket: string;
    offerId: string;
    confirmed: boolean;
    purchaseAmount?: number;
    currentStamps?: number;
    idempotencyKey: string;
  }
) {
  if (!input.idempotencyKey) {
    throw badRequest("Idempotency-Key is required");
  }

  const shopId = String(req.shopId);
  const actorId = req.auth!.id;

  const existing = await LoyaltyTransaction.findOne({
    shopId,
    idempotencyKey: input.idempotencyKey,
  });

  if (existing) {
    return {
      duplicate: true,
      transactionId: existing.transactionId,
      card: await presentCard(String(existing.cardId)),
    };
  }

  let ticket: ReturnType<typeof verifyScanTicket>;

  try {
    ticket = verifyScanTicket(input.scanTicket);
  } catch {
    throw badRequest("Scan ticket is invalid or expired");
  }

  if (ticket.shopId !== shopId) {
    throw forbidden("Scan ticket belongs to another shop");
  }

  await loadVerifiedSession(ticket.sessionId, shopId, ticket.jti);

  const customer = await User.findById(ticket.customerId);

  if (!customer || customer.status !== "active") {
    throw forbidden("Customer account is not active");
  }
  await assertCustomerActiveAtShop(String(customer._id), shopId);

  const shop = await Shop.findById(shopId);

  if (!shop || shop.status !== "active") {
    throw forbidden("Shop is not active");
  }

  if (
    shop.settings?.loyalty?.requirePurchaseConfirmation !== false &&
    !input.confirmed
  ) {
    throw badRequest("Confirmation is required before recording a stamp");
  }

  const minimumPurchaseAmount =
    shop.settings?.loyalty?.minimumPurchaseAmount ?? 0;
  if (input.purchaseAmount !== undefined || minimumPurchaseAmount > 0) {
    const purchaseAmount = Number(input.purchaseAmount);
    if (
      !Number.isFinite(purchaseAmount) ||
      purchaseAmount <= 0 ||
      purchaseAmount < minimumPurchaseAmount
    ) {
      throw badRequest(
        `Purchase amount must be at least ${minimumPurchaseAmount}`
      );
    }
  }

  const offer = await Offer.findOne({
    _id: input.offerId,
    shopId,
  });

  if (!offer) {
    throw notFound("Offer not found for this shop");
  }

  if (!liveOffer(offer)) {
    throw badRequest("Offer is not currently available");
  }

  const session = await mongoose.startSession();

  let cardId = "";
  let unlocked = false;
  let transactionId = "";
  let newCustomer = false;

  try {
    await session.withTransaction(async () => {
      let card = await LoyaltyCard.findOne({
        customerId: customer._id,
        shopId,
        offerId: offer._id,
      }).session(session);

      if (!card) {
        const existingCustomerCard = await LoyaltyCard.findOne({
          customerId: customer._id,
          shopId,
        }).session(session);

        if (!existingCustomerCard) {
          newCustomer = true;
        }

        const created = await LoyaltyCard.create(
          [
            {
              customerId: customer._id,
              shopId,
              offerId: offer._id,
              currentStamps: 0,
              spendProgress: 0,
              cycle: 1,
              lifetimeStamps: 0,
              status: "active",
            },
          ],
          { session }
        );

        card = created[0];
      }

      if (card.status === "completed") {
        throw badRequest("This loyalty card is already completed");
      }

      const openReward = await Reward.findOne({
        cardId: card._id,
        status: "available",
      }).session(session);

      if (openReward) {
        throw conflict(
          "A reward is already available. Redeem it before awarding more progress."
        );
      }

      if (card.lastStampAt) {
        const elapsed = Date.now() - card.lastStampAt.getTime();

        if (elapsed < env.stampDuplicateWindowSeconds * 1000) {
          throw conflict(
            "A stamp was already recorded for this customer moments ago"
          );
        }
      }

      const before =
        offer.rewardType === "spend"
          ? card.spendProgress
          : card.currentStamps;

      if (offer.rewardType === "spend") {
        const amount = Number(input.purchaseAmount);

        if (!Number.isFinite(amount) || amount <= 0) {
          throw badRequest(
            "Purchase amount is required for spend offers"
          );
        }

        if (amount > env.maxPurchaseAmount) {
          throw badRequest(
            "Purchase amount exceeds the allowed maximum"
          );
        }

        card.spendProgress =
          Math.round((card.spendProgress + amount) * 100) / 100;

        card.lifetimeStamps += 1;
      } else {
        card.currentStamps += 1;
        card.lifetimeStamps += 1;
      }

      card.lastStampAt = new Date();

      const reached =
        offer.rewardType === "spend"
          ? card.spendProgress >= offer.spendThreshold
          : card.currentStamps >= offer.requiredStamps;

      if (reached) {
        if (
          offer.maxRedemptions &&
          offer.redemptionCount >= offer.maxRedemptions
        ) {
          throw badRequest(
            "This offer has reached its maximum redemptions"
          );
        }

        await Reward.create(
          [
            {
              customerId: customer._id,
              shopId,
              offerId: offer._id,
              cardId: card._id,
              cycle: card.cycle,
              title: offer.rewardDescription,
              description: offer.title,
              quantity: offer.rewardQuantity,
              status: "available",
              unlockedAt: new Date(),
              expiresAt: offer.expiryDate,
            },
          ],
          { session }
        );

        unlocked = true;
      }

      await card.save({ session });

      transactionId = randomId();

      await LoyaltyTransaction.create(
        [
          {
            transactionId,
            idempotencyKey: input.idempotencyKey,
            type: "stamp",
            customerId: customer._id,
            shopId,
            offerId: offer._id,
            cardId: card._id,
            actorId,
            stampsBefore: before,
            stampsAfter:
              offer.rewardType === "spend"
                ? card.spendProgress
                : card.currentStamps,
            stampsEarned:
              offer.rewardType === "spend" ? 0 : 1,
            purchaseAmount:
              offer.rewardType === "spend"
                ? Number(input.purchaseAmount)
                : undefined,
            status: "completed",
          },
        ],
        { session }
      );

      cardId = String(card._id);
    });
  } finally {
    await session.endSession();
  }

  // Existing customer stamp notification
  await notifyUser({
    userId: String(customer._id),
    shopId,
    type: "stamp",
    title: "New loyalty progress",
    body: `${shop.name} recorded progress on ${offer.title}.`,
    preference: "stamps",
    data: { offerId: String(offer._id) },
  });

  // Existing customer reward-unlocked notification
  if (unlocked) {
    await notifyUser({
      userId: String(customer._id),
      shopId,
      type: "reward_unlocked",
      title: "Reward unlocked",
      body: `${offer.rewardDescription} is ready to redeem at ${shop.name}.`,
      preference: "rewards",
      data: { offerId: String(offer._id) },
    });
  }

  // Notify shop owner when a customer joins for the first time
  if (newCustomer) {
    await notifyShopOwner({
      shopId,
      preference: "newCustomer",
      type: "new_customer",
      title: "New customer!",
      body: `${customer.name} joined your loyalty programme.`,
      data: {
        customerId: String(customer._id),
      },
      dedupeKey: `new-customer:${customer._id}`,
    });
  }

  const card = await presentCard(cardId);

  emitRealtime(`customer:${customer._id}`, "loyalty:updated", card);
  emitRealtime(`shop:${shopId}`, "loyalty:updated", card);

  await writeAudit(
    req,
    "loyalty.award",
    "LoyaltyTransaction",
    transactionId,
    { offerId: String(offer._id) },
    shopId
  );

  return {
    duplicate: false,
    transactionId,
    rewardUnlocked: unlocked,
    card,
  };
}

export async function redeemReward(
  req: Request,
  input: {
    scanTicket: string;
    rewardId?: string;
    offerId?: string;
    confirmed: boolean;
    idempotencyKey: string;
  }
) {
  if (!input.confirmed) {
    throw badRequest("Confirmation is required before redeeming a reward");
  }

  if (!input.idempotencyKey) {
    throw badRequest("Idempotency-Key is required");
  }

  const shopId = String(req.shopId);
  const actorId = req.auth!.id;
  const shop = await Shop.findById(shopId);
  if (!shop) throw notFound("Shop not found");
  if (shop.settings?.loyalty?.allowRewardRedemption === false) {
    throw forbidden("Reward redemption is disabled for this shop");
  }

  const existing = await LoyaltyTransaction.findOne({
    shopId,
    idempotencyKey: input.idempotencyKey,
  });

  if (existing) {
    return {
      duplicate: true,
      transactionId: existing.transactionId,
      card: await presentCard(String(existing.cardId)),
    };
  }

  let ticket: ReturnType<typeof verifyScanTicket>;

  try {
    ticket = verifyScanTicket(input.scanTicket);
  } catch {
    throw badRequest("Scan ticket is invalid or expired");
  }

  if (ticket.shopId !== shopId) {
    throw forbidden("Scan ticket belongs to another shop");
  }

  await loadVerifiedSession(ticket.sessionId, shopId, ticket.jti);
  const customer = await User.findById(ticket.customerId);
  if (!customer || customer.status !== "active") {
    throw forbidden("Customer account is not active");
  }
  await assertCustomerActiveAtShop(String(customer._id), shopId);

  const rewardQuery: Record<string, unknown> = {
    customerId: ticket.customerId,
    shopId,
    status: "available",
  };

  if (input.rewardId) {
    rewardQuery._id = input.rewardId;
  }

  if (input.offerId) {
    rewardQuery.offerId = input.offerId;
  }

  const reward = await Reward.findOne(rewardQuery);

  if (!reward) {
    throw badRequest("No redeemable reward is available");
  }

  if (reward.expiresAt && reward.expiresAt.getTime() < Date.now()) {
    reward.status = "expired";
    await reward.save();

    throw badRequest("This reward has expired");
  }

  const offer = await Offer.findOne({
    _id: reward.offerId,
    shopId,
  });

  if (!offer) {
    throw notFound("Offer not found");
  }

  if (
    offer.maxRedemptions &&
    offer.redemptionCount >= offer.maxRedemptions
  ) {
    throw badRequest(
      "This offer has reached its maximum redemptions"
    );
  }

  const session = await mongoose.startSession();

  let transactionId = "";

  try {
    await session.withTransaction(async () => {
      const fresh = await Reward.findOne({
        _id: reward._id,
        status: "available",
      }).session(session);

      if (!fresh) {
        throw conflict("This reward has already been redeemed");
      }

      const already = await RewardRedemption.findOne({
        rewardId: fresh._id,
      }).session(session);

      if (already) {
        throw conflict("This reward has already been redeemed");
      }

      fresh.status = "redeemed";
      fresh.redeemedAt = new Date();

      await fresh.save({ session });

      transactionId = randomId();

      await RewardRedemption.create(
        [
          {
            rewardId: fresh._id,
            customerId: fresh.customerId,
            shopId,
            offerId: fresh.offerId,
            actorId,
            transactionId,
            redeemedAt: new Date(),
          },
        ],
        { session }
      );

      const card = await LoyaltyCard.findById(fresh.cardId).session(
        session
      );

      if (!card) {
        throw notFound("Loyalty card not found");
      }

      const before =
        offer.rewardType === "spend"
          ? card.spendProgress
          : card.currentStamps;

      if (
        offer.repeatable &&
        shop.settings?.loyalty?.autoResetAfterRedemption === true
      ) {
        card.currentStamps = 0;
        card.spendProgress = 0;
        card.cycle += 1;
        card.status = "active";
      } else {
        card.status = "completed";
      }

      await card.save({ session });

      offer.redemptionCount += 1;
      await offer.save({ session });

      await LoyaltyTransaction.create(
        [
          {
            transactionId,
            idempotencyKey: input.idempotencyKey,
            type: "redemption",
            customerId: fresh.customerId,
            shopId,
            offerId: fresh.offerId,
            cardId: card._id,
            actorId,
            stampsBefore: before,
            stampsAfter:
              offer.rewardType === "spend"
                ? card.spendProgress
                : card.currentStamps,
            stampsEarned: 0,
            rewardId: fresh._id,
            status: "completed",
          },
        ],
        { session }
      );
    });
  } catch (error) {
    if ((error as { code?: number }).code === 11000) {
      throw conflict("This reward has already been redeemed");
    }

    throw error;
  } finally {
    await session.endSession();
  }

  // Existing customer reward-redemption notification
  await notifyUser({
    userId: String(reward.customerId),
    shopId,
    type: "reward_redeemed",
    title: "Reward redeemed",
    body: `${reward.title} was redeemed at ${shop?.name ?? "the shop"}.`,
    preference: "rewards",
  });

  // Notify shop owner when a reward is redeemed
  await notifyShopOwner({
    shopId,
    preference: "rewardRedeemed",
    type: "reward_redeemed",
    title: "Reward redeemed",
    body: `${reward.title} was redeemed by a customer.`,
    data: {
      rewardId: String(reward._id),
      customerId: String(reward.customerId),
    },
    dedupeKey: `reward-redeemed:${reward._id}`,
  });

  const card = await presentCard(String(reward.cardId));

  emitRealtime(`customer:${reward.customerId}`, "loyalty:updated", card);
  emitRealtime(`shop:${shopId}`, "loyalty:updated", card);

  await writeAudit(
    req,
    "loyalty.redeem",
    "Reward",
    String(reward._id),
    {},
    shopId
  );

  return {
    duplicate: false,
    transactionId,
    card,
  };
}

export async function adjustStamps(
  req: Request,
  cardId: string,
  input: {
    stamps: number;
    reason: string;
  }
) {
  if (!input.reason || input.reason.trim().length < 3) {
    throw badRequest("A reason is required for adjustments");
  }

  const shopId = String(req.shopId);

  const card = await LoyaltyCard.findOne({
    _id: cardId,
    shopId,
  });

  if (!card) {
    throw notFound("Loyalty card not found");
  }

  const offer = await Offer.findById(card.offerId);

  if (!offer) {
    throw notFound("Offer not found");
  }

  const next = Math.floor(Number(input.stamps));

  if (
    !Number.isFinite(next) ||
    next < 0 ||
    next > offer.requiredStamps
  ) {
    throw badRequest(
      "Adjusted stamps are outside the allowed range"
    );
  }

  const before = card.currentStamps;

  card.currentStamps = next;
  await card.save();

  const transactionId = randomId();

  await LoyaltyTransaction.create({
    transactionId,
    type: "adjustment",
    customerId: card.customerId,
    shopId,
    offerId: card.offerId,
    cardId: card._id,
    actorId: req.auth!.id,
    stampsBefore: before,
    stampsAfter: next,
    stampsEarned: next - before,
    reason: input.reason.trim(),
    status: "completed",
  });

  await writeAudit(
    req,
    "loyalty.adjust",
    "LoyaltyCard",
    String(card._id),
    {
      before,
      after: next,
      reason: input.reason.trim(),
    },
    shopId
  );

  return presentCard(String(card._id));
}

export { presentCard };
