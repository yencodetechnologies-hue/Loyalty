import { Request, Response } from "express";
import { randomUUID } from "node:crypto";
import mongoose from "mongoose";
import { SubscriptionPlan } from "../models/SubscriptionPlan";
import { ShopSubscription, ShopSubscriptionStatus } from "../models/ShopSubscription";
import { SubscriptionTransaction, SubscriptionTransactionStatus } from "../models/SubscriptionTransaction";
import { InvoiceCounter } from "../models/InvoiceCounter";
import { Shop } from "../models/Shop";
import { User } from "../models/User";
import { ensureDefaultSubscriptionPlans } from "../services/subscriptionPlans";
import { expireEndedSubscriptions } from "../services/subscriptionLifecycle";
import { badRequest, conflict, forbidden, notFound } from "../utils/errors";
import { pageParams, pageResult } from "../utils/pagination";
import { env } from "../config/env";
import {
  cancelRazorpaySubscription,
  createRazorpayOrder,
  captureRazorpayPayment,
  epochSecondsToDate,
  getRazorpayPayment,
  getRazorpaySubscription,
  type RazorpayPayment,
  type RazorpaySubscription,
  verifyCheckoutSignature,
  verifyOrderSignature,
  verifyWebhookSignature,
} from "../services/razorpay";

function identity(req: Request) {
  if (!req.auth?.shopId) throw notFound("Shop not found");
  if (req.auth.role !== "shop_owner") throw forbidden("Only the shop owner can access subscription billing.");
  return { shopId: req.auth.shopId, ownerId: req.auth.id };
}

const activeStatuses: ShopSubscriptionStatus[] = ["authenticated", "active", "past_due"];
type CurrentSubscriptionCondition =
  | { status: { $in: ShopSubscriptionStatus[] } }
  | { status: "cancelled"; cancelAtCycleEnd: true; currentPeriodEnd: { $gt: Date } };
type CurrentSubscriptionFilter = {
  shopId: mongoose.Types.ObjectId;
  $or: CurrentSubscriptionCondition[];
};

function currentSubscriptionsFilter(shopId: string): CurrentSubscriptionFilter {
  return {
    shopId: new mongoose.Types.ObjectId(shopId),
    $or: [
      { status: { $in: ["created", "authenticated", "active", "past_due"] } },
      {
        status: "cancelled",
        cancelAtCycleEnd: true,
        currentPeriodEnd: { $gt: new Date() },
      },
    ],
  };
}

function addOneMonth(date: Date) {
  const result = new Date(date);
  const day = result.getUTCDate();
  result.setUTCDate(1);
  result.setUTCMonth(result.getUTCMonth() + 1);
  const lastDay = new Date(Date.UTC(result.getUTCFullYear(), result.getUTCMonth() + 1, 0)).getUTCDate();
  result.setUTCDate(Math.min(day, lastDay));
  return result;
}

function paidPeriodStart(current: { currentPeriodEnd?: Date } | null) {
  const now = new Date();
  return current?.currentPeriodEnd && current.currentPeriodEnd > now
    ? new Date(current.currentPeriodEnd)
    : now;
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
  await expireEndedSubscriptions(shopId);
  const [plans, subscriptions, history] = await Promise.all([
    SubscriptionPlan.find({ active: true }).sort({ priceMonthly: 1 }),
    ShopSubscription.find(currentSubscriptionsFilter(shopId))
      .sort({ createdAt: -1 })
      .populate("planId", "name description features priceMonthly currency trialDays"),
    ShopSubscription.find({ shopId }).sort({ createdAt: -1 }).limit(20),
  ]);
  const current = subscriptions.find((item) => item.status !== "created") ?? subscriptions[0] ?? null;
  const trialUsedPlanIds = await ShopSubscription.distinct("planId", {
    shopId,
    planId: { $in: plans.filter((plan) => plan.trialDays > 0).map((plan) => plan._id) },
  });
  res.json({ success: true, data: { plans, current, history, trialUsedPlanIds } });
}

export async function createCheckout(req: Request, res: Response) {
  const { shopId, ownerId } = identity(req);
  await expireEndedSubscriptions(shopId);
  const [plan, shop, owner, subscriptions] = await Promise.all([
    SubscriptionPlan.findOne({ _id: req.body.planId, active: true }),
    Shop.findById(shopId),
    User.findById(ownerId),
    ShopSubscription.find(currentSubscriptionsFilter(shopId)).sort({ createdAt: -1 }),
  ]);
  if (!plan) throw notFound("This plan is unavailable");
  if (!shop || !owner) throw notFound("Shop account not found");
  const current = subscriptions.find((item) => item.status !== "created") ?? subscriptions[0] ?? null;
  const currentIsLive = Boolean(current && (
    current.status === "created" ||
    activeStatuses.includes(current.status) ||
    (current.status === "cancelled" && current.cancelAtCycleEnd)
  ));

  if (plan.priceMonthly === 0) {
    if (plan.trialDays > 0 && await ShopSubscription.exists({ shopId, planId: plan._id })) {
      throw conflict("This shop has already used this free trial.");
    }
    if (currentIsLive) {
      throw conflict("Your shop already has an active subscription.");
    }
    const periodStart = new Date();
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
      ...(plan.trialDays > 0 ? { trialShopId: shop._id } : {}),
      currentPeriodStart: periodStart,
      ...(plan.trialDays > 0
        ? { currentPeriodEnd: new Date(periodStart.getTime() + plan.trialDays * 24 * 60 * 60 * 1000) }
        : {}),
      cancelAtCycleEnd: false,
    }).catch((error: { code?: number }) => {
      if (error.code === 11000) throw conflict("This shop has already used this free trial.");
      throw error;
    });
    return res.status(201).json({ success: true, data: { free: true, current: subscription } });
  }

  if (current?.gatewaySubscriptionId) {
    throw conflict("This shop has an existing recurring Razorpay subscription. Cancel it before switching to manual monthly billing.");
  }
  const currentPlan = current ? await SubscriptionPlan.findById(current.planId) : null;
  const isRenewal = Boolean(current && String(current.planId) === String(plan._id));
  if (currentIsLive && !isRenewal && !(currentPlan?.trialDays && plan.priceMonthly > 0)) {
    throw conflict("Your shop already has an active subscription.");
  }

  const pending = await SubscriptionTransaction.findOne({
    shopId,
    planId: plan._id,
    status: "pending",
    orderId: { $exists: true },
    createdAt: { $gte: new Date(Date.now() - 30 * 60 * 1000) },
  }).sort({ createdAt: -1 });
  if (pending?.orderId) {
    return res.status(200).json({
      success: true,
      data: {
        keyId: env.razorpayKeyId,
        orderId: pending.orderId,
        transactionId: pending.transactionId,
        subscriptionId: String(pending.subscriptionId),
        amount: pending.amount,
        currency: pending.currency,
        plan: { name: pending.planName },
        prefill: { name: owner.name, email: owner.email, contact: shop.mobile },
      },
    });
  }

  const subscription = isRenewal
    ? current!
    : await ShopSubscription.create({
        shopId,
        ownerId,
        planId: plan._id,
        planName: plan.name,
        amountMonthly: plan.priceMonthly,
        currency: plan.currency,
        entitlements: plan.entitlements,
        gateway: "razorpay",
        status: "created",
        cancelAtCycleEnd: false,
      });
  const periodStart = paidPeriodStart(isRenewal ? current : null);
  const transactionId = `subtxn_${randomUUID()}`;
  const amount = Math.round(plan.priceMonthly * 100);
  const transaction = await SubscriptionTransaction.create({
    transactionId,
    shopId,
    subscriptionId: subscription._id,
    planId: plan._id,
    planName: plan.name,
    amount,
    currency: plan.currency,
    status: "pending",
    billingPeriodStart: periodStart,
    billingPeriodEnd: addOneMonth(periodStart),
    isRenewal,
    attemptNumber: 1,
  });
  try {
    const order = await createRazorpayOrder({
      amount,
      currency: plan.currency,
      receipt: transactionId,
      notes: {
        shopId: String(shop._id),
        ownerId: String(owner._id),
        subscriptionId: String(subscription._id),
        transactionId,
        planId: String(plan._id),
      },
    });
    transaction.orderId = order.id;
    await transaction.save();
    subscription.gatewayOrderId = order.id;
    await subscription.save();
    res.status(201).json({
      success: true,
      data: {
        keyId: env.razorpayKeyId,
        orderId: order.id,
        transactionId,
        subscriptionId: String(subscription._id),
        amount: order.amount,
        currency: order.currency,
        plan: { name: plan.name, description: plan.description, priceMonthly: plan.priceMonthly },
        prefill: { name: owner.name, email: owner.email, contact: shop.mobile },
      },
    });
  } catch (error) {
    transaction.status = "failed";
    transaction.failureReason = error instanceof Error ? error.message : "Could not create payment order.";
    await transaction.save();
    if (!isRenewal) {
      subscription.status = "failed";
      await subscription.save();
    }
    throw error;
  }
}

async function createInvoiceNumber(session: mongoose.ClientSession, date: Date) {
  const counter = await InvoiceCounter.findOneAndUpdate(
    { _id: "shop-subscription-invoice" },
    { $inc: { sequence: 1 } },
    { upsert: true, new: true, setDefaultsOnInsert: true, session },
  );
  const month = `${date.getUTCFullYear()}${String(date.getUTCMonth() + 1).padStart(2, "0")}`;
  return `LR-${month}-${String(counter.sequence).padStart(6, "0")}`;
}

async function paymentAttemptFor(
  shopId: string | undefined,
  orderId: string,
  paymentId?: string,
) {
  const scope = shopId ? { shopId } : {};
  if (paymentId) {
    const existing = await SubscriptionTransaction.findOne({ ...scope, orderId, paymentId });
    if (existing) return existing;
  }
  const unassignedAttempt = await SubscriptionTransaction.findOne({
    ...scope,
    orderId,
    status: { $in: ["pending", "failed", "cancelled"] },
    paymentId: { $exists: false },
  }).sort({ attemptNumber: -1 });
  if (unassignedAttempt) return unassignedAttempt;

  const template = await SubscriptionTransaction.findOne({ ...scope, orderId })
    .sort({ attemptNumber: 1 });
  if (!template) return null;
  if (!paymentId) return template;
  const attemptNumber = await SubscriptionTransaction.countDocuments({ ...scope, orderId }) + 1;
  return SubscriptionTransaction.create({
    transactionId: `subtxn_${randomUUID()}`,
    shopId: template.shopId,
    subscriptionId: template.subscriptionId,
    planId: template.planId,
    planName: template.planName,
    orderId,
    amount: template.amount,
    currency: template.currency,
    status: "pending",
    attemptNumber,
    billingPeriodStart: template.billingPeriodStart,
    billingPeriodEnd: template.billingPeriodEnd,
    isRenewal: template.isRenewal,
  });
}

async function syncLegacyCharges(shopId: string) {
  const subscriptions = await ShopSubscription.find({
    shopId,
    "charges.0": { $exists: true },
  });
  for (const subscription of subscriptions) {
    for (const charge of subscription.charges) {
      if (await SubscriptionTransaction.exists({ paymentId: charge.paymentId })) continue;
      const paidAt = new Date(charge.paidAt);
      const counter = await InvoiceCounter.findOneAndUpdate(
        { _id: "shop-subscription-invoice" },
        { $inc: { sequence: 1 } },
        { upsert: true, new: true, setDefaultsOnInsert: true },
      );
      const month = `${paidAt.getUTCFullYear()}${String(paidAt.getUTCMonth() + 1).padStart(2, "0")}`;
      const invoiceNumber = `LR-${month}-${String(counter.sequence).padStart(6, "0")}`;
      try {
        await SubscriptionTransaction.create({
          transactionId: `legacy_${subscription._id}_${charge.paymentId}`,
          shopId: subscription.shopId,
          subscriptionId: subscription._id,
          planId: subscription.planId,
          planName: subscription.planName,
          paymentId: charge.paymentId,
          amount: charge.amount,
          currency: charge.currency,
          status: "paid",
          attemptNumber: 1,
          invoiceNumber,
          paidAt,
          isRenewal: true,
        });
      } catch (error) {
        if ((error as { code?: number }).code !== 11000) throw error;
      }
    }
  }
}

async function activatePaidTransaction(
  transactionId: mongoose.Types.ObjectId,
  payment: RazorpayPayment,
  eventId?: string,
) {
  const session = await mongoose.startSession();
  try {
    await session.withTransaction(async () => {
      const transaction = await SubscriptionTransaction.findById(transactionId).session(session);
      if (!transaction) throw notFound("Payment transaction not found");
      if (transaction.status === "paid") {
        if (transaction.paymentId !== payment.id) {
          throw conflict("A different payment has already completed this order.");
        }
        if (eventId && !transaction.webhookEventIds.includes(eventId)) {
          transaction.webhookEventIds.push(eventId);
          await transaction.save({ session });
        }
        return;
      }

      if (
        payment.order_id !== transaction.orderId ||
        payment.amount !== transaction.amount ||
        payment.currency !== transaction.currency ||
        payment.status !== "captured"
      ) {
        throw badRequest("The captured payment does not match this subscription order.");
      }
      const subscription = await ShopSubscription.findOne({
        _id: transaction.subscriptionId,
        shopId: transaction.shopId,
      }).session(session);
      if (!subscription) throw notFound("Subscription record not found");

      const paidAt = epochSecondsToDate(payment.created_at) ?? new Date();
      const periodStart = transaction.isRenewal
        ? paidPeriodStart(subscription)
        : paidAt;
      const periodEnd = addOneMonth(periodStart);
      transaction.paymentId = payment.id;
      transaction.amount = payment.amount;
      transaction.currency = payment.currency;
      transaction.status = "paid";
      transaction.method = payment.method;
      transaction.failureReason = undefined;
      transaction.paidAt = paidAt;
      transaction.invoiceNumber = await createInvoiceNumber(session, paidAt);
      transaction.billingPeriodStart = periodStart;
      transaction.billingPeriodEnd = periodEnd;
      if (eventId && !transaction.webhookEventIds.includes(eventId)) {
        transaction.webhookEventIds.push(eventId);
      }

      if (!transaction.isRenewal) {
        await ShopSubscription.updateMany(
          {
            shopId: transaction.shopId,
            _id: { $ne: subscription._id },
            status: { $in: activeStatuses },
          },
          { $set: { status: "cancelled", cancelAtCycleEnd: false } },
          { session },
        );
      }
      subscription.gateway = "razorpay";
      subscription.gatewayOrderId = transaction.orderId;
      subscription.gatewayPaymentId = payment.id;
      subscription.status = "active";
      subscription.currentPeriodStart = periodStart;
      subscription.currentPeriodEnd = periodEnd;
      subscription.cancelAtCycleEnd = false;
      if (!subscription.charges.some((charge) => charge.paymentId === payment.id)) {
        subscription.charges.push({
          paymentId: payment.id,
          amount: payment.amount,
          currency: payment.currency,
          status: "paid",
          paidAt,
        });
      }
      await Promise.all([transaction.save({ session }), subscription.save({ session })]);
    });
  } finally {
    await session.endSession();
  }
  return SubscriptionTransaction.findById(transactionId);
}

async function recordPaymentFailure(
  transaction: InstanceType<typeof SubscriptionTransaction>,
  input: {
    paymentId?: string;
    reason?: string;
    status: "failed" | "cancelled";
    eventId?: string;
  },
) {
  if (transaction.status === "paid") return transaction;
  if (input.paymentId) {
    const duplicate = await SubscriptionTransaction.findOne({
      paymentId: input.paymentId,
      _id: { $ne: transaction._id },
    });
    if (duplicate) throw conflict("This payment has already been recorded.");
    transaction.paymentId = input.paymentId;
  }
  transaction.status = input.status;
  transaction.failureReason = input.reason?.trim().slice(0, 500) || undefined;
  if (input.eventId && !transaction.webhookEventIds.includes(input.eventId)) {
    transaction.webhookEventIds.push(input.eventId);
  }
  await transaction.save();
  if (!transaction.isRenewal) {
    await ShopSubscription.updateOne(
      { _id: transaction.subscriptionId, status: "created" },
      { $set: { status: "failed" } },
    );
  }
  return transaction;
}

async function recordPaymentAuthorization(
  transaction: InstanceType<typeof SubscriptionTransaction>,
  payment: RazorpayPayment,
  eventId?: string,
) {
  if (
    payment.order_id !== transaction.orderId ||
    payment.amount !== transaction.amount ||
    payment.currency !== transaction.currency ||
    payment.status !== "authorized"
  ) {
    throw badRequest("The authorized payment does not match this subscription order.");
  }
  if (transaction.status === "paid") return transaction;
  transaction.paymentId = payment.id;
  transaction.status = "authorized";
  transaction.method = payment.method;
  if (eventId && !transaction.webhookEventIds.includes(eventId)) {
    transaction.webhookEventIds.push(eventId);
  }
  await transaction.save();
  return transaction;
}

export async function verifyCheckout(req: Request, res: Response) {
  const { shopId } = identity(req);
  const { paymentId, signature } = req.body as {
    paymentId: string;
    signature: string;
    orderId?: string;
    subscriptionId?: string;
  };

  if (!req.body.orderId && req.body.subscriptionId) {
    const legacy = await ShopSubscription.findOne({
      shopId,
      gatewaySubscriptionId: req.body.subscriptionId,
    });
    if (!legacy) throw notFound("Subscription checkout was not found");
    if (!verifyCheckoutSignature(paymentId, req.body.subscriptionId, signature)) {
      throw badRequest("Payment verification failed");
    }
    const remote = await getRazorpaySubscription(req.body.subscriptionId);
    if (remote.plan_id !== legacy.gatewayPlanId) {
      throw badRequest("The payment does not match this subscription plan");
    }
    legacy.gatewayPaymentId = paymentId;
    legacy.status = statusFromGateway(remote.status);
    if (!legacy.charges.some((charge) => charge.paymentId === paymentId)) {
      legacy.charges.push({
        paymentId,
        amount: legacy.amountMonthly * 100,
        currency: legacy.currency,
        status: "paid",
        paidAt: new Date(),
      });
    }
    legacy.currentPeriodStart = epochSecondsToDate(remote.current_start) ?? legacy.currentPeriodStart;
    legacy.currentPeriodEnd = epochSecondsToDate(remote.current_end) ?? legacy.currentPeriodEnd;
    await legacy.save();
    return res.json({ success: true, data: legacy });
  }

  const orderId = String(req.body.orderId ?? "");
  const transaction = await paymentAttemptFor(shopId, orderId, paymentId);
  if (!transaction) throw notFound("Payment order was not found for this shop.");
  if (transaction.status === "paid") {
    if (transaction.paymentId !== paymentId) throw conflict("This order has already been paid.");
    return res.json({ success: true, data: transaction });
  }
  if (!verifyOrderSignature(orderId, paymentId, signature)) {
    throw badRequest("Payment verification failed");
  }

  let payment = await getRazorpayPayment(paymentId);
  if (
    payment.order_id !== orderId ||
    payment.amount !== transaction.amount ||
    payment.currency !== transaction.currency
  ) {
    throw badRequest("The payment does not match this shop's order.");
  }
  if (payment.status === "authorized") {
    payment = await captureRazorpayPayment(payment.id, payment.amount, payment.currency);
  }
  if (payment.status !== "captured") {
    if (payment.status === "failed") {
      await recordPaymentFailure(transaction, {
        paymentId,
        reason: payment.error_description ?? payment.error_reason ?? "Razorpay reported a failed payment.",
        status: "failed",
      });
    }
    throw conflict("Payment has not been captured. Your subscription was not activated.");
  }

  const completed = await activatePaidTransaction(transaction._id, payment);
  res.json({ success: true, data: completed });
}

export async function markPaymentFailure(req: Request, res: Response) {
  const { shopId } = identity(req);
  const transaction = await paymentAttemptFor(shopId, req.body.orderId, req.body.paymentId);
  if (!transaction) throw notFound("Payment order was not found for this shop.");
  const updated = await recordPaymentFailure(transaction, {
    paymentId: req.body.paymentId,
    reason: req.body.reason,
    status: req.body.status,
  });
  res.json({ success: true, data: updated });
}

export async function listTransactions(req: Request, res: Response) {
  const { shopId } = identity(req);
  await syncLegacyCharges(shopId);
  const { page, limit, skip } = pageParams(req);
  const status = String(req.query.status ?? "all");
  const validStatuses = ["pending", "authorized", "paid", "failed", "cancelled", "refunded"];
  if (status !== "all" && !validStatuses.includes(status)) {
    throw badRequest("Invalid transaction status filter.");
  }
  const filter = {
    shopId,
    ...(status !== "all" ? { status: status as SubscriptionTransactionStatus } : {}),
  };
  const [items, total] = await Promise.all([
    SubscriptionTransaction.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit),
    SubscriptionTransaction.countDocuments(filter),
  ]);
  res.json({ success: true, data: pageResult(items, total, page, limit) });
}

function escapeHtml(value: unknown) {
  return String(value ?? "").replace(/[&<>"']/g, (character) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  })[character]!);
}

export async function downloadInvoice(req: Request, res: Response) {
  const { shopId } = identity(req);
  if (!mongoose.isValidObjectId(req.params.id)) {
    throw notFound("Paid invoice was not found for this shop.");
  }
  const transaction = await SubscriptionTransaction.findOne({
    _id: req.params.id,
    shopId,
    status: "paid",
  });
  if (!transaction) throw notFound("Paid invoice was not found for this shop.");
  if (!transaction.invoiceNumber) throw conflict("An invoice has not been issued for this payment.");
  const shop = await Shop.findById(shopId);
  if (!shop) throw notFound("Shop not found");

  const money = new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: transaction.currency,
  }).format(transaction.amount / 100);
  const period = transaction.billingPeriodStart && transaction.billingPeriodEnd
    ? `${transaction.billingPeriodStart.toLocaleDateString("en-IN")} – ${transaction.billingPeriodEnd.toLocaleDateString("en-IN")}`
    : "Not available";
  const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Invoice ${escapeHtml(transaction.invoiceNumber)}</title><style>body{font:16px Arial,sans-serif;color:#261531;margin:40px auto;max-width:760px;padding:24px}header{border-bottom:2px solid #a24bb5;padding-bottom:16px}h1{color:#792a9f}table{border-collapse:collapse;width:100%;margin:28px 0}th,td{padding:12px;border-bottom:1px solid #eaddec;text-align:left}th{color:#654275}.total{font-size:20px;font-weight:bold;text-align:right}.muted{color:#786d7b;font-size:13px}@media print{body{margin:0;max-width:none}}</style></head><body><header><h1>${escapeHtml(env.appName)}</h1><p>Subscription payment invoice</p></header><p><strong>Invoice number:</strong> ${escapeHtml(transaction.invoiceNumber)}<br><strong>Payment date:</strong> ${escapeHtml(transaction.paidAt?.toLocaleString("en-IN") ?? "Not available")}<br><strong>Payment reference:</strong> ${escapeHtml(transaction.paymentId)}<br><strong>Order reference:</strong> ${escapeHtml(transaction.orderId)}</p><h2>Billed shop</h2><p>${escapeHtml(shop.name)}<br>${escapeHtml(shop.address)}, ${escapeHtml(shop.city)}, ${escapeHtml(shop.state)} ${escapeHtml(shop.country)}<br>${escapeHtml(shop.email)} · ${escapeHtml(shop.mobile)}</p><table><thead><tr><th>Plan</th><th>Billing period</th><th>Payment method</th><th>Amount paid</th></tr></thead><tbody><tr><td>${escapeHtml(transaction.planName)}</td><td>${escapeHtml(period)}</td><td>${escapeHtml(transaction.method ?? "Not provided")}</td><td>${escapeHtml(money)}</td></tr></tbody></table><p class="total">Total paid: ${escapeHtml(money)}</p><p class="muted">Tax information: no tax rate or tax registration details are configured in the billing system. This document does not claim to be a GST tax invoice.</p></body></html>`;
  res
    .status(200)
    .type("html")
    .setHeader("Content-Disposition", `attachment; filename="${transaction.invoiceNumber}.html"`)
    .send(html);
}

export async function cancelSubscription(req: Request, res: Response) {
  const { shopId } = identity(req);
  await expireEndedSubscriptions(shopId);
  const current = await ShopSubscription.findOne({
    shopId,
    status: { $in: activeStatuses },
  }).sort({ createdAt: -1 });
  if (!current) throw notFound("There is no active subscription to cancel");
  if (current.cancelAtCycleEnd) throw conflict("Subscription cancellation is already scheduled.");

  if (current.gateway === "razorpay" && current.gatewaySubscriptionId) {
    const remote = await cancelRazorpaySubscription(current.gatewaySubscriptionId);
    current.currentPeriodEnd = epochSecondsToDate(remote.current_end) ?? current.currentPeriodEnd;
  }
  if (!current.currentPeriodEnd || current.currentPeriodEnd <= new Date()) {
    current.status = "cancelled";
  } else {
    current.cancelAtCycleEnd = true;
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
  const payment = req.body?.payload?.payment?.entity as RazorpayPayment | undefined;
  const order = req.body?.payload?.order?.entity as { id?: string } | undefined;
  const orderId = payment?.order_id ?? order?.id;
  if (orderId && ["payment.authorized", "payment.captured", "order.paid", "payment.failed"].includes(event)) {
    const transaction = await paymentAttemptFor(undefined, orderId, payment?.id);
    if (!transaction) return res.json({ success: true, received: true });
    if (eventId && transaction.webhookEventIds.includes(eventId)) {
      return res.json({ success: true, received: true });
    }
    if (event === "payment.failed") {
      await recordPaymentFailure(transaction, {
        paymentId: payment?.id,
        reason: payment?.error_description ?? payment?.error_reason ?? "Razorpay reported a failed payment.",
        status: "failed",
        eventId,
      });
    } else if (event === "payment.authorized" && payment) {
      await recordPaymentAuthorization(transaction, payment, eventId);
    } else if (payment) {
      await activatePaidTransaction(transaction._id, payment, eventId);
    }
    return res.json({ success: true, received: true });
  }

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
  const legacyPayment = req.body?.payload?.payment?.entity as {
    id?: string;
    amount?: number;
    currency?: string;
    created_at?: number;
  } | undefined;
  const filter: Record<string, unknown> = { gatewaySubscriptionId: entity.id };
  if (eventId) filter.webhookEventIds = { $ne: eventId };
  const charge = event === "subscription.charged" && legacyPayment?.id
    ? {
        paymentId: legacyPayment.id,
        amount: Number(legacyPayment.amount ?? 0),
        currency: legacyPayment.currency ?? "INR",
        status: "paid" as const,
        paidAt: epochSecondsToDate(legacyPayment.created_at) ?? new Date(),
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
