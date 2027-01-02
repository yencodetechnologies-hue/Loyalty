import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { CheckCircle2, ChevronLeft, ChevronRight, CreditCard, Crown, Download, Gift, History, Layers3, Loader2, RefreshCw } from "lucide-react";
import { toast } from "sonner";
import { api, apiError } from "../../services/api";
import { ErrorState, Skeleton } from "../../components/ui";
import { DataTable } from "../../components/DataTable";
import { useAuth } from "../../context/AuthContext";
import { ShopPageHero } from "../../components/ShopPageHero";
import subscriptionHero from "../../assets/adminsettings.png";
import billingEmpty from "../../assets/adminreports.png";
import subscriptionPlanGift from "../../assets/adminrewards.png";
import "./ShopSubscription.css";

type Plan = {
  _id: string;
  name: string;
  description: string;
  priceMonthly: number;
  trialDays: number;
  currency: string;
  features: string[];
  entitlements: string[];
};

type CurrentSubscription = {
  _id: string;
  planId?: string | { _id: string; trialDays?: number };
  planName: string;
  amountMonthly: number;
  currency: string;
  status: string;
  gateway: "razorpay" | "free" | "admin";
  currentPeriodEnd?: string;
  cancelAtCycleEnd: boolean;
  gatewaySubscriptionId?: string;
};

type SubscriptionData = {
  plans: Plan[];
  current: CurrentSubscription | null;
  trialUsedPlanIds: string[];
};

type SubscriptionTransaction = {
  _id: string;
  transactionId: string;
  orderId?: string;
  paymentId?: string;
  planName: string;
  amount: number;
  currency: string;
  status: string;
  createdAt: string;
  method?: string;
  failureReason?: string;
  invoiceNumber?: string;
  billingPeriodStart?: string;
  billingPeriodEnd?: string;
  paidAt?: string;
};

const entitlementLabels: Record<string, string> = {
  staff_management: "Staff management",
  report_exports: "Report exports",
  offer_images: "Offer images",
};

type RazorpayCheckoutOptions = {
  key: string;
  order_id: string;
  amount: number;
  currency: string;
  name: string;
  description: string;
  prefill?: { name?: string; email?: string; contact?: string };
  theme: { color: string };
  handler: (result: { razorpay_payment_id: string; razorpay_order_id: string; razorpay_signature: string }) => void;
  modal: { ondismiss: () => void };
};

type RazorpayCheckoutInstance = {
  open: () => void;
  close?: () => void;
  on: (event: "payment.failed", handler: (result: { error?: { description?: string; metadata?: { order_id?: string; payment_id?: string } } }) => void) => void;
};

type RazorpayWindow = Window & {
  Razorpay?: new (options: RazorpayCheckoutOptions) => RazorpayCheckoutInstance;
};

function loadRazorpay() {
  return new Promise<boolean>((resolve) => {
    const browser = window as RazorpayWindow;
    if (browser.Razorpay) return resolve(true);
    const existing = document.querySelector<HTMLScriptElement>("script[data-razorpay-checkout]");
    if (existing) {
      if (browser.Razorpay) return resolve(true);
      existing.addEventListener("load", () => resolve(Boolean(browser.Razorpay)), { once: true });
      existing.addEventListener("error", () => resolve(false), { once: true });
      return;
    }
    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.async = true;
    script.dataset.razorpayCheckout = "true";
    script.onload = () => resolve(Boolean(browser.Razorpay));
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

export function ShopSubscription({ showHeader = true }: { showHeader?: boolean }) {
  const { user } = useAuth();
  const canManage = user?.role === "shop_owner";
  const client = useQueryClient();
  const [busyPlanId, setBusyPlanId] = useState("");
  const [cancelling, setCancelling] = useState(false);
  const [billingStatus, setBillingStatus] = useState("all");
  const [billingPage, setBillingPage] = useState(1);
  const [downloadingInvoiceId, setDownloadingInvoiceId] = useState("");
  const query = useQuery({
    queryKey: ["shop-subscription"],
    queryFn: async () => (await api.get("/shop/subscription")).data.data as SubscriptionData,
  });
  const transactionsQuery = useQuery({
    queryKey: ["shop-subscription-transactions", billingStatus, billingPage],
    queryFn: async () => (await api.get("/shop/subscription/transactions", {
      params: { status: billingStatus, page: billingPage, limit: 10 },
    })).data.data as { items: SubscriptionTransaction[]; total: number; page: number; pages: number },
  });

  async function refresh() {
    await Promise.all([
      client.invalidateQueries({ queryKey: ["shop-subscription"] }),
      client.invalidateQueries({ queryKey: ["shop-subscription-transactions"] }),
    ]);
  }

  async function choosePlan(plan: Plan) {
    setBusyPlanId(plan._id);
    try {
      const response = await api.post("/shop/subscription/checkout", { planId: plan._id });
      const checkout = response.data.data as {
        free?: boolean;
        keyId?: string;
        orderId?: string;
        transactionId?: string;
        amount?: number;
        currency?: string;
        prefill?: { name?: string; email?: string; contact?: string };
      };
      if (checkout.free) {
        toast.success(`${plan.name} plan is active`);
        setBusyPlanId("");
        await refresh();
        return;
      }

      if (!checkout.keyId || !checkout.orderId || !checkout.amount || !checkout.currency) {
        throw new Error("Payment checkout could not be started. Please contact support.");
      }
      const loaded = await loadRazorpay();
      const browser = window as RazorpayWindow;
      if (!loaded || !browser.Razorpay) {
        throw new Error("Payment checkout did not load. Check your connection and try again.");
      }

      let paymentHandled = false;
      const instance = new browser.Razorpay({
        key: checkout.keyId,
        order_id: checkout.orderId,
        amount: checkout.amount,
        currency: checkout.currency,
        name: "Loyalty Rewards",
        description: `${plan.name} · one month. Renewal is manual; no automatic charges are made.`,
        prefill: checkout.prefill,
        theme: { color: "#9637a8" },
        handler: (result) => {
          paymentHandled = true;
          void api.post("/shop/subscription/verify", {
            paymentId: result.razorpay_payment_id,
            orderId: result.razorpay_order_id || checkout.orderId,
            signature: result.razorpay_signature,
          }).then(async () => {
            toast.success("Payment verified and subscription activated.");
            setBusyPlanId("");
            await refresh();
          }).catch((error: unknown) => {
            setBusyPlanId("");
            toast.error(apiError(error));
            void refresh();
          });
        },
        modal: {
          ondismiss: () => {
            if (!paymentHandled) {
              void api.post("/shop/subscription/payment-failure", {
                orderId: checkout.orderId,
                status: "cancelled",
                reason: "Checkout was closed before payment completed.",
              }).then(refresh).catch((error: unknown) => toast.error(apiError(error)));
            }
            setBusyPlanId("");
          },
        },
      });
      instance.on("payment.failed", (result) => {
        paymentHandled = true;
        const orderId = result.error?.metadata?.order_id || checkout.orderId;
        const paymentId = result.error?.metadata?.payment_id;
        void api.post("/shop/subscription/payment-failure", {
          orderId,
          paymentId,
          status: "failed",
          reason: result.error?.description || "Payment was not completed.",
        }).then(refresh).catch((error: unknown) => toast.error(apiError(error)));
        toast.error(result.error?.description || "Payment was not completed.");
        setBusyPlanId("");
        instance.close?.();
      });
      instance.open();
    } catch (error) {
      toast.error(apiError(error));
      setBusyPlanId("");
    }
  }

  async function cancelPlan() {
    if (!window.confirm("End this subscription at the current billing-period end? Access remains active until then, and no further payment will be taken.")) return;
    setCancelling(true);
    try {
      await api.post("/shop/subscription/cancel");
      toast.success("Subscription will end after the current billing period.");
      await refresh();
    } catch (error) {
      toast.error(apiError(error));
    } finally {
      setCancelling(false);
    }
  }

  async function downloadInvoice(transaction: SubscriptionTransaction) {
    setDownloadingInvoiceId(transaction._id);
    try {
      const response = await api.get(
        `/shop/subscription/transactions/${transaction._id}/invoice`,
        { responseType: "blob" },
      );
      const url = URL.createObjectURL(response.data as Blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `${transaction.invoiceNumber ?? transaction.transactionId}.html`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (error) {
      toast.error(apiError(error));
    } finally {
      setDownloadingInvoiceId("");
    }
  }

  if (query.isLoading) return <Skeleton className="h-48" />;
  if (query.isError) return <ErrorState message={apiError(query.error)} />;
  if (!query.data) return <ErrorState message="Subscription data could not be loaded." />;

  const current = query.data.current;
  const hasCurrent = Boolean(current && (
    ["created", "authenticated", "active", "past_due"].includes(current.status) ||
    (current.status === "cancelled" && current.cancelAtCycleEnd && current.currentPeriodEnd && new Date(current.currentPeriodEnd) > new Date())
  ));
  const blocksPlanChange = Boolean(current?.gatewaySubscriptionId);
  const currentPlanId = typeof current?.planId === "string" ? current.planId : current?.planId?._id;
  const isTrial = current?.gateway === "free" && (
    (typeof current.planId === "object" && (current.planId?.trialDays ?? 0) > 0) ||
    current.planName === "Free Trial"
  );
  const trialDaysRemaining = current?.currentPeriodEnd
    ? Math.max(0, Math.ceil((new Date(current.currentPeriodEnd).getTime() - Date.now()) / 86_400_000))
    : 0;
  const featuredPlan = query.data.plans.reduce<Plan | null>((best, plan) => !best || plan.priceMonthly > best.priceMonthly ? plan : best, null);
  const formatMoney = (amount: number, currency = "INR") => new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency,
    maximumFractionDigits: 0,
  }).format(amount);
  const nextBilling = current?.currentPeriodEnd
    ? new Date(current.currentPeriodEnd).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" })
    : "–";
  const transactionItems = transactionsQuery.data?.items ?? [];
  const billingRows = transactionItems.map((transaction) => {
    const transactionDate = transaction.paidAt ?? transaction.createdAt;
    const period = transaction.billingPeriodStart && transaction.billingPeriodEnd
      ? `${new Date(transaction.billingPeriodStart).toLocaleDateString("en-IN")} – ${new Date(transaction.billingPeriodEnd).toLocaleDateString("en-IN")}`
      : "—";
    return [
      <span title={transaction.transactionId}>
        {new Date(transactionDate).toLocaleDateString("en-IN")}
        <small className="block max-w-32 truncate font-mono text-[9px]">{transaction.transactionId}</small>
      </span>,
      transaction.planName,
      formatMoney(transaction.amount / 100, transaction.currency),
      transaction.method ?? "—",
      <span className="capitalize" title={transaction.failureReason ?? undefined}>{transaction.status.replaceAll("_", " ")}</span>,
      period,
      transaction.status === "paid" ? (
        <button
          type="button"
          className="inline-flex items-center gap-1 text-xs font-bold text-[#8621a2] disabled:opacity-50"
          disabled={downloadingInvoiceId === transaction._id}
          onClick={() => void downloadInvoice(transaction)}
          title={`Download invoice ${transaction.invoiceNumber ?? ""}`}
        >
          <Download size={13} />
          {downloadingInvoiceId === transaction._id ? "Downloading…" : "Invoice"}
        </button>
      ) : "—",
    ];
  });
  const currentStatusLabel = current?.status.replaceAll("_", " ") ?? "";

  return (
    <div className="shop-subscription-page">
      {showHeader && <ShopPageHero title="Subscription" description="Choose a plan and manage shop billing. Premium renewals are manual; no automatic charges are made." image={subscriptionHero} imageAlt="Subscription calendar and crown" />}

      <section className="subscription-summary" aria-label="Subscription summary">
        <article className="subscription-summary-card summary-current">
          <span className="subscription-summary-icon"><CreditCard size={17} /></span>
          <span>
            <small>Current Plan</small>
            <strong>{hasCurrent && current ? current.status === "created" ? `Payment pending · ${current.planName}` : current.planName : "No active plan"}</strong>
            {hasCurrent && current && <small className="capitalize">{isTrial && current.status === "active" ? `${trialDaysRemaining} trial days remaining` : currentStatusLabel}</small>}
          </span>
          {hasCurrent && current?.cancelAtCycleEnd && <i className="summary-cancelled">Ending</i>}
        </article>
        <article className="subscription-summary-card summary-cost">
          <span className="subscription-summary-icon"><Gift size={17} /></span>
          <span><small>Plan Cost</small><strong>{hasCurrent && current ? <>{formatMoney(current.amountMonthly, current.currency)}<em> / month</em></> : "–"}</strong></span>
        </article>
        <article className="subscription-summary-card summary-next">
          <span className="subscription-summary-icon"><RefreshCw size={17} /></span>
          <span><small>{isTrial ? "Trial Ends" : "Next Billing"}</small><strong>{hasCurrent ? nextBilling : "–"}</strong></span>
        </article>
      </section>

      <div className="subscription-panels">
        <section className="subscription-panel available-plans-panel">
          <h2><Layers3 size={17} />Available Plans</h2>
          {!canManage && <p className="subscription-owner-note">Only the shop owner can change the billing plan.</p>}
          {query.data.plans.length ? <div className="subscription-plan-list">
            {query.data.plans.map((plan) => {
              const isCurrent = currentPlanId ? currentPlanId === plan._id : current?.planName === plan.name;
              const pendingCurrent = isCurrent && current?.status === "created";
              const canRenewCurrent = isCurrent && plan.priceMonthly > 0 && hasCurrent && current?.status !== "created" && !blocksPlanChange;
              const trialUsed = plan.trialDays > 0 && query.data.trialUsedPlanIds.includes(plan._id);
              const recommended = featuredPlan?._id === plan._id;
              return <article key={plan._id} className={`subscription-plan-card${isCurrent ? " is-current" : ""}`}>
                <img className="subscription-plan-gift" src={subscriptionPlanGift} alt="" />
                <div className="subscription-plan-top">
                  <span className="subscription-plan-medal"><Crown size={22} fill="currentColor" /></span>
                  <div className="subscription-plan-details">
                    <div className="subscription-plan-name-row"><h3>{plan.name}</h3>{recommended && <span className="subscription-recommended"><Crown size={10} fill="currentColor" />Recommended</span>}</div>
                    <p>{plan.description || "Membership"}</p>
                    <strong className="subscription-plan-price">{plan.trialDays > 0 ? plan.trialDays + "-day free trial" : <>{formatMoney(plan.priceMonthly, plan.currency)}<small> / month</small></>}</strong>
                  </div>
                </div>
                  {(plan.features.length > 0 || plan.entitlements?.length > 0) && <ul className="subscription-features">{(plan.features.length ? plan.features : plan.entitlements.map((feature) => entitlementLabels[feature] ?? feature)).slice(0, 4).map((feature) => <li key={feature}><CheckCircle2 size={12} fill="currentColor" />{feature}</li>)}</ul>}
                <button
                  type="button"
                  onClick={() => void choosePlan(plan)}
                  disabled={!canManage || busyPlanId !== "" || blocksPlanChange || (isCurrent && !pendingCurrent && !canRenewCurrent) || (trialUsed && !pendingCurrent)}
                  className="subscription-plan-action"
                >
                  {busyPlanId === plan._id ? <><Loader2 size={14} className="animate-spin" />Starting checkout…</> : pendingCurrent ? "Retry checkout" : canRenewCurrent ? "Renew Premium" : isCurrent ? "Current plan" : trialUsed ? "Trial used" : plan.trialDays > 0 ? "Start free trial" : plan.priceMonthly === 0 ? "Choose free plan" : <><Crown size={14} fill="currentColor" />Subscribe</>}
                </button>
              </article>;
            })}
          </div> : <div className="subscription-empty-plans">The platform administrator has not published a subscription plan yet.</div>}
        </section>

        <section className="subscription-panel billing-history-panel">
          <h2><History size={17} />Billing History</h2>
          {canManage && hasCurrent && current && !current.cancelAtCycleEnd && current.amountMonthly > 0 && current.status !== "created" && <button type="button" onClick={() => void cancelPlan()} disabled={cancelling} className="subscription-cancel-action">{cancelling ? "Cancelling…" : "Cancel subscription"}</button>}
          <div className="subscription-billing-filters">
            <label htmlFor="subscription-transaction-status">Status</label>
            <select
              id="subscription-transaction-status"
              value={billingStatus}
              onChange={(event) => {
                setBillingStatus(event.target.value);
                setBillingPage(1);
              }}
            >
              <option value="all">All transactions</option>
              <option value="pending">Pending</option>
              <option value="authorized">Authorized</option>
              <option value="paid">Paid</option>
              <option value="failed">Failed</option>
              <option value="cancelled">Cancelled</option>
              <option value="refunded">Refunded</option>
            </select>
          </div>
          {transactionsQuery.isError ? <ErrorState message={apiError(transactionsQuery.error)} /> : transactionsQuery.isLoading ? <Skeleton className="h-24" /> : billingRows.length ? (
            <>
              <div className="subscription-billing-table">
                <DataTable
                  compact
                  columns={["Date / Transaction", "Plan", "Amount", "Method", "Status", "Billing period", "Invoice"]}
                  rows={billingRows}
                />
              </div>
              <div className="subscription-billing-pagination">
                <span>{transactionsQuery.data?.total ?? 0} transaction(s)</span>
                <div>
                  <button
                    type="button"
                    aria-label="Previous billing page"
                    disabled={billingPage <= 1}
                    onClick={() => setBillingPage((page) => Math.max(1, page - 1))}
                  ><ChevronLeft size={15} /></button>
                  <span>Page {transactionsQuery.data?.page ?? billingPage} of {transactionsQuery.data?.pages ?? 1}</span>
                  <button
                    type="button"
                    aria-label="Next billing page"
                    disabled={billingPage >= (transactionsQuery.data?.pages ?? 1)}
                    onClick={() => setBillingPage((page) => page + 1)}
                  ><ChevronRight size={15} /></button>
                </div>
              </div>
            </>
          ) : <div className="subscription-history-empty"><img src={billingEmpty} alt="" /><h3>{billingStatus === "all" ? "No billing history" : "No matching transactions"}</h3><p>{billingStatus === "all" ? "Payments and payment attempts will appear here." : "Try selecting another payment status."}</p></div>}
        </section>
      </div>
    </div>
  );
}
