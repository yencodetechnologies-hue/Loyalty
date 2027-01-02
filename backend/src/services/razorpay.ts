import { createHmac, timingSafeEqual } from "node:crypto";
import { AppError, badRequest } from "../utils/errors";
import { env } from "../config/env";
import { ISubscriptionPlan, SubscriptionPlan } from "../models/SubscriptionPlan";

export interface RazorpaySubscription {
  id: string;
  status: string;
  current_start?: number | null;
  current_end?: number | null;
  plan_id?: string;
  notes?: Record<string, string>;
}

export interface RazorpayOrder {
  id: string;
  amount: number;
  currency: string;
  status: string;
}

export interface RazorpayPayment {
  id: string;
  order_id: string;
  amount: number;
  currency: string;
  status: string;
  method?: string;
  error_description?: string;
  error_reason?: string;
  created_at?: number;
}

function requireApiCredentials() {
  if (!env.razorpayKeyId || !env.razorpayKeySecret) {
    throw new AppError(503, "Razorpay is not configured. Add the server-side API key ID and secret.", "PAYMENT_GATEWAY_NOT_CONFIGURED");
  }
}

async function razorpayRequest<T>(path: string, method: "GET" | "POST", body?: unknown): Promise<T> {
  requireApiCredentials();
  let response: Response;
  try {
    response = await fetch(`https://api.razorpay.com/v1${path}`, {
      method,
      headers: {
        Authorization: `Basic ${Buffer.from(`${env.razorpayKeyId}:${env.razorpayKeySecret}`).toString("base64")}`,
        ...(body ? { "Content-Type": "application/json" } : {}),
      },
      ...(body ? { body: JSON.stringify(body) } : {}),
      signal: AbortSignal.timeout(15000),
    });
  } catch {
    throw new AppError(502, "Could not reach Razorpay. Please try again.", "PAYMENT_GATEWAY_UNAVAILABLE");
  }
  const result = (await response.json().catch(() => ({}))) as {
    id?: string;
    error?: { description?: string; reason?: string };
  };
  if (!response.ok) {
    if (response.status === 401 || /authentication failed/i.test(result.error?.description ?? "")) {
      throw new AppError(
        503,
        "Razorpay rejected the configured API credentials. Set a matching key ID and secret from the same test or live mode, then restart the backend.",
        "PAYMENT_GATEWAY_AUTH_FAILED",
      );
    }
    throw new AppError(502, result.error?.description ?? "Razorpay could not complete the request.", "PAYMENT_GATEWAY_ERROR", {
      reason: result.error?.reason,
    });
  }
  return result as T;
}

export async function createRazorpayPlan(
  plan: Pick<ISubscriptionPlan, "name" | "description" | "priceMonthly" | "currency">,
  localPlanId: string,
): Promise<string> {
  requireApiCredentials();
  if (plan.priceMonthly <= 0) throw badRequest("Free plans do not need a payment gateway plan.");
  const amount = Math.round(plan.priceMonthly * 100);
  if (!Number.isSafeInteger(amount) || amount < 100) {
    throw badRequest("Paid monthly plans must cost at least ₹1.");
  }
  const gatewayPlan = await razorpayRequest<{ id: string }>("/plans", "POST", {
    period: "monthly",
    interval: 1,
    item: {
      name: plan.name,
      amount,
      currency: plan.currency,
      description: plan.description || `${plan.name} monthly subscription`,
    },
    notes: { localPlanId },
  });
  return gatewayPlan.id;
}

export async function ensureRazorpayPlan(
  plan: ISubscriptionPlan & { _id: { toString(): string }; save: () => Promise<unknown> },
): Promise<string> {
  if (plan.razorpayPlanId) return plan.razorpayPlanId;
  const gatewayPlanId = await createRazorpayPlan(plan, plan._id.toString());
  plan.razorpayPlanId = gatewayPlanId;
  await plan.save();
  return gatewayPlanId;
}

export async function createRazorpaySubscription(
  planId: string,
  notes: Record<string, string>,
): Promise<RazorpaySubscription> {
  return razorpayRequest<RazorpaySubscription>("/subscriptions", "POST", {
    plan_id: planId,
    total_count: 1200,
    quantity: 1,
    customer_notify: 1,
    notes,
  });
}

export async function createRazorpayOrder(input: {
  amount: number;
  currency: string;
  receipt: string;
  notes: Record<string, string>;
}): Promise<RazorpayOrder> {
  if (!Number.isSafeInteger(input.amount) || input.amount < 100) {
    throw badRequest("The payment amount must be at least ₹1.");
  }
  const order = await razorpayRequest<RazorpayOrder>("/orders", "POST", {
    amount: input.amount,
    currency: input.currency,
    receipt: input.receipt.slice(0, 40),
    payment_capture: 1,
    notes: input.notes,
  });
  if (!order.id || order.amount !== input.amount || order.currency !== input.currency) {
    throw new AppError(502, "Razorpay returned an order that does not match the requested amount and currency.", "PAYMENT_GATEWAY_INVALID_ORDER");
  }
  return order;
}

export async function getRazorpayPayment(id: string): Promise<RazorpayPayment> {
  return razorpayRequest<RazorpayPayment>(`/payments/${encodeURIComponent(id)}`, "GET");
}

export async function captureRazorpayPayment(
  id: string,
  amount: number,
  currency: string,
): Promise<RazorpayPayment> {
  return razorpayRequest<RazorpayPayment>(
    `/payments/${encodeURIComponent(id)}/capture`,
    "POST",
    { amount, currency },
  );
}

export async function getRazorpaySubscription(id: string): Promise<RazorpaySubscription> {
  return razorpayRequest<RazorpaySubscription>(`/subscriptions/${encodeURIComponent(id)}`, "GET");
}

export async function cancelRazorpaySubscription(id: string, atCycleEnd = true): Promise<RazorpaySubscription> {
  return razorpayRequest<RazorpaySubscription>(`/subscriptions/${encodeURIComponent(id)}/cancel`, "POST", {
    cancel_at_cycle_end: atCycleEnd ? 1 : 0,
  });
}

function safeHexEqual(expected: string, actual: string) {
  if (!/^[a-f\d]+$/i.test(actual) || expected.length !== actual.length) return false;
  return timingSafeEqual(Buffer.from(expected, "hex"), Buffer.from(actual, "hex"));
}

export function verifyCheckoutSignature(paymentId: string, subscriptionId: string, signature: string) {
  requireApiCredentials();
  const expected = createHmac("sha256", env.razorpayKeySecret)
    .update(`${paymentId}|${subscriptionId}`)
    .digest("hex");
  return safeHexEqual(expected, signature);
}

export function verifyOrderSignature(orderId: string, paymentId: string, signature: string) {
  requireApiCredentials();
  const expected = createHmac("sha256", env.razorpayKeySecret)
    .update(`${orderId}|${paymentId}`)
    .digest("hex");
  return safeHexEqual(expected, signature);
}

export function verifyWebhookSignature(rawBody: Buffer, signature: string | undefined) {
  if (!env.razorpayWebhookSecret) {
    throw new AppError(503, "Razorpay webhook secret is not configured.", "PAYMENT_GATEWAY_NOT_CONFIGURED");
  }
  if (!signature) return false;
  const expected = createHmac("sha256", env.razorpayWebhookSecret).update(rawBody).digest("hex");
  return safeHexEqual(expected, signature);
}

export function epochSecondsToDate(value: number | null | undefined) {
  return value ? new Date(value * 1000) : undefined;
}

export async function refreshGatewayPlan(planId: string) {
  const plan = await SubscriptionPlan.findById(planId);
  if (!plan || plan.priceMonthly <= 0) return undefined;
  return ensureRazorpayPlan(plan);
}
