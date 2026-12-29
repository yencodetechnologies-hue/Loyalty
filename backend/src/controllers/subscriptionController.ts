import { Request, Response } from "express";
import { SubscriptionPlan } from "../models/SubscriptionPlan";
import { ShopSubscription, ShopSubscriptionStatus } from "../models/ShopSubscription";
import { Shop } from "../models/Shop";
import { User } from "../models/User";
import { ensureDefaultSubscriptionPlans } from "../services/subscriptionPlans";
import { badRequest, conflict, notFound } from "../utils/errors";
import {
  cancelRazorpaySubscription,
  createRazorpaySubscription,
  ensureRazorpayPlan,
  epochSecondsToDate,
  getRazorpaySubscription,
  type RazorpaySubscription,
  verifyCheckoutSignature,
  verifyWebhookSignature,
} from "../services/razorpay";

function identity(req: Request) {
  if (!req.auth?.shopId) throw notFound("Shop not found");
  return { shopId: req.auth.shopId, ownerId: req.auth.id };
}

const activeStatuses: ShopSubscriptionStatus[] = ["created", "authenticated", "active", "past_due"];

async function expireEndedManualSubscriptions(shopId: string) {
  await ShopSubscription.updateMany(
    {
      shopId,
      status: "active",
      gateway: { $in: ["free", "admin"] },
      currentPeriodEnd: { $lte: new Date() },
    },
    { $set: { status: "expired" } },
  );
}

function statusFromGateway(status: string): ShopSubscriptionStatus {
  if (["active", "authenticated", "created", "pending", "halted", "cancelled", "completed", "expired"].includes(status)) {
    if (status === "pending" || status === "halted") return "past_due";
    return status as ShopSubscriptionStatus;
  }
  return "created";
}

export async function getShopSubscription(req: Request, res: Response) {
  const { shopId } = identity(req);
  await ensureDefaultSubscriptionPlans();
  await expireEndedManualSubscriptions(shopId);
  const [plans, current, history] = await Promise.all([
    SubscriptionPlan.find({ active: true }).sort({ priceMonthly: 1 }),
    ShopSubscription.findOne({ shopId, status: { $in: activeStatuses } })
      .sort({ createdAt: -1 })
      .populate("planId", "name description features priceMonthly currency"),
    ShopSubscription.find({ shopId }).sort({ createdAt: -1 }).limit(20),
  ]);
  res.json({ success: true, data: { plans, current, history } });
}

export async function createCheckout(req: Request, res: Response) {
  const { shopId, ownerId } = identity(req);
  await expireEndedManualSubscriptions(shopId);
  const [plan, shop, owner, current] = await Promise.all([
    SubscriptionPlan.findOne({ _id: req.body.planId, active: true }),
    Shop.findById(shopId),
    User.findById(ownerId),
    ShopSubscription.findOne({ shopId, status: { $in: activeStatuses } }).sort({ createdAt: -1 }),
  ]);
  if (!plan) throw notFound("This plan is unavailable");
  if (!shop || !owner) throw notFound("Shop account not found");
  if (plan.trialDays > 0 && await ShopSubscription.exists({ shopId, planId: plan._id })) {
    throw conflict("This shop has already used this free trial.");
  }
  if (current?.gateway === "razorpay" && current.status === "created" && current.gatewaySubscriptionId) {
    await cancelRazorpaySubscription(current.gatewaySubscriptionId, false);
    current.status = "cancelled";
    await current.save();
  } else if (current?.gateway === "razorpay") {
    throw conflict("Cancel your current subscription and wait for its billing period to end before choosing another plan.");
  }
  if (current && current.gateway !== "razorpay") {
    current.status = "cancelled";
    await current.save();
  }

  if (plan.priceMonthly === 0) {
    const subscription = await ShopSubscription.create({
      shopId,
      ownerId,
      planId: plan._id,
      planName: plan.name,
      amountMonthly: 0,
      currency: plan.currency,
      entitlements: plan.entitlements,
      gateway: "free",
      status: "active",
      currentPeriodStart: new Date(),
      ...(plan.trialDays > 0
        ? { currentPeriodEnd: new Date(Date.now() + plan.trialDays * 24 * 60 * 60 * 1000) }
        : {}),
      cancelAtCycleEnd: false,
    });
    return res.status(201).json({ success: true, data: { free: true, current: subscription } });
  }

  const gatewayPlanId = await ensureRazorpayPlan(plan);
  const gatewaySubscription = await createRazorpaySubscription(gatewayPlanId, {
    shopId: String(shop._id),
    ownerId: String(owner._id),
    planId: String(plan._id),
  });
  const subscription = await ShopSubscription.create({
    shopId,
    ownerId,
    planId: plan._id,
    planName: plan.name,
    amountMonthly: plan.priceMonthly,
    currency: plan.currency,
    entitlements: plan.entitlements,
    gateway: "razorpay",
    gatewayPlanId,
    gatewaySubscriptionId: gatewaySubscription.id,
    status: statusFromGateway(gatewaySubscription.status),
    currentPeriodStart: epochSecondsToDate(gatewaySubscription.current_start),
    currentPeriodEnd: epochSecondsToDate(gatewaySubscription.current_end),
    cancelAtCycleEnd: false,
  });

  res.status(201).json({
    success: true,
    data: {
      keyId: process.env.RAZORPAY_KEY_ID,
      subscriptionId: gatewaySubscription.id,
      plan: { name: plan.name, description: plan.description, priceMonthly: plan.priceMonthly, currency: plan.currency },
      current: subscription,
      prefill: { name: owner.name, email: owner.email, contact: shop.mobile },
    },
  });
}

export async function verifyCheckout(req: Request, res: Response) {
  const { shopId } = identity(req);
  const { paymentId, subscriptionId, signature } = req.body as {
    paymentId: string;
    subscriptionId: string;
    signature: string;
  };
  const local = await ShopSubscription.findOne({ shopId, gatewaySubscriptionId: subscriptionId });
  if (!local) throw notFound("Subscription checkout was not found");
  if (!verifyCheckoutSignature(paymentId, subscriptionId, signature)) {
    throw badRequest("Payment verification failed");
  }
  const remote = await getRazorpaySubscription(subscriptionId);
  const plan = await SubscriptionPlan.findById(local.planId);
  if (!plan || remote.plan_id !== local.gatewayPlanId) {
    throw badRequest("The payment does not match this subscription plan");
  }
  local.gatewayPaymentId = paymentId;
  local.status = statusFromGateway(remote.status);
  if (!local.charges.some((charge) => charge.paymentId === paymentId)) {
    local.charges.push({
      paymentId,
      amount: local.amountMonthly * 100,
      currency: local.currency,
      status: "paid",
      paidAt: new Date(),
    });
  }
  local.currentPeriodStart = epochSecondsToDate(remote.current_start) ?? local.currentPeriodStart;
  local.currentPeriodEnd = epochSecondsToDate(remote.current_end) ?? local.currentPeriodEnd;
  await local.save();
  res.json({ success: true, data: local });
}

export async function cancelSubscription(req: Request, res: Response) {
  const { shopId } = identity(req);
  await expireEndedManualSubscriptions(shopId);
  const current = await ShopSubscription.findOne({ shopId, status: { $in: activeStatuses } }).sort({ createdAt: -1 });
  if (!current) throw notFound("There is no active subscription to cancel");

  if (current.gateway === "razorpay" && current.gatewaySubscriptionId) {
    const remote = await cancelRazorpaySubscription(current.gatewaySubscriptionId);
    current.cancelAtCycleEnd = true;
    current.status = statusFromGateway(remote.status);
    current.currentPeriodEnd = epochSecondsToDate(remote.current_end) ?? current.currentPeriodEnd;
  } else {
    current.status = "cancelled";
  }
  await current.save();
  res.json({ success: true, data: current });
}

export async function razorpayWebhook(req: Request, res: Response) {
  const rawBody = (req as Request & { rawBody?: Buffer }).rawBody;
  if (!rawBody || !verifyWebhookSignature(rawBody, req.header("x-razorpay-signature"))) {
    return res.status(400).json({ success: false, error: { message: "Invalid webhook signature" } });
  }
  const eventId = req.header("x-razorpay-event-id");
  const event = String(req.body?.event ?? "");
  const entity = req.body?.payload?.subscription?.entity as RazorpaySubscription & {
    current_start?: number;
    current_end?: number;
    cancel_at_cycle_end?: boolean;
  } | undefined;
  if (!entity?.id) return res.json({ success: true, received: true });

  const eventStatuses: Record<string, ShopSubscriptionStatus> = {
    "subscription.authenticated": "authenticated",
    "subscription.activated": "active",
    "subscription.charged": "active",
    "subscription.pending": "past_due",
    "subscription.halted": "past_due",
    "subscription.cancelled": "cancelled",
    "subscription.completed": "completed",
    "subscription.expired": "expired",
    "subscription.resumed": "active",
  };
  const nextStatus = eventStatuses[event];
  if (!nextStatus) return res.json({ success: true, received: true });

  const update: Record<string, unknown> = {
    status: nextStatus,
    cancelAtCycleEnd: Boolean(entity.cancel_at_cycle_end),
  };
  const start = epochSecondsToDate(entity.current_start);
  const end = epochSecondsToDate(entity.current_end);
  if (start) update.currentPeriodStart = start;
  if (end) update.currentPeriodEnd = end;
  const payment = req.body?.payload?.payment?.entity as {
    id?: string;
    amount?: number;
    currency?: string;
    created_at?: number;
  } | undefined;
  const filter: Record<string, unknown> = { gatewaySubscriptionId: entity.id };
  if (eventId) filter.webhookEventIds = { $ne: eventId };
  const charge = event === "subscription.charged" && payment?.id
    ? {
        paymentId: payment.id,
        amount: Number(payment.amount ?? 0),
        currency: payment.currency ?? "INR",
        status: "paid" as const,
        paidAt: epochSecondsToDate(payment.created_at) ?? new Date(),
      }
    : undefined;
  if (charge) filter["charges.paymentId"] = { $ne: charge.paymentId };
  await ShopSubscription.updateOne(filter, {
    $set: update,
    ...((eventId || charge) ? {
      $addToSet: {
        ...(eventId ? { webhookEventIds: eventId } : {}),
        ...(charge ? { charges: charge } : {}),
      },
    } : {}),
  });
  res.json({ success: true, received: true });
}
