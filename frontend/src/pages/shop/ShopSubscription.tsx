import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { CheckCircle2, CreditCard, Crown, Gift, History, Layers3, Loader2, RefreshCw } from "lucide-react";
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
  planName: string;
  amountMonthly: number;
  currency: string;
  status: string;
  gateway: "razorpay" | "free" | "admin";
  currentPeriodEnd?: string;
  cancelAtCycleEnd: boolean;
};

type SubscriptionHistoryItem = {
  _id: string;
  planName: string;
  amountMonthly: number;
  currency: string;
  status: string;
  createdAt: string;
  charges: Array<{ paymentId: string; amount: number; currency: string; status: string; paidAt: string }>;
};

const entitlementLabels: Record<string, string> = {
  staff_management: "Staff management",
  report_exports: "Report exports",
  offer_images: "Offer images",
};

type RazorpayCheckoutOptions = {
  key: string;
  subscription_id: string;
  name: string;
  description: string;
  prefill?: { name?: string; email?: string; contact?: string };
  theme: { color: string };
  handler: (result: { razorpay_payment_id: string; razorpay_subscription_id: string; razorpay_signature: string }) => void;
  modal: { ondismiss: () => void };
};

type RazorpayCheckoutInstance = {
  open: () => void;
  on: (event: "payment.failed", handler: (result: { error?: { description?: string } }) => void) => void;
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
  const query = useQuery({
    queryKey: ["shop-subscription"],
    queryFn: async () => (await api.get("/shop/subscription")).data.data as {
      plans: Plan[];
      current: CurrentSubscription | null;
      history: SubscriptionHistoryItem[];
    },
  });

  async function refresh() {
    await client.invalidateQueries({ queryKey: ["shop-subscription"] });
  }

  async function choosePlan(plan: Plan) {
    setBusyPlanId(plan._id);
    try {
      const response = await api.post("/shop/subscription/checkout", { planId: plan._id });
      const checkout = response.data.data as {
        free?: boolean;
        keyId?: string;
        subscriptionId?: string;
        prefill?: { name?: string; email?: string; contact?: string };
      };
      if (checkout.free) {
        toast.success(`${plan.name} plan is active`);
        setBusyPlanId("");
        await refresh();
        return;
      }

      if (!checkout.keyId || !checkout.subscriptionId) {
        throw new Error("Payment checkout could not be started. Please contact support.");
      }
      const loaded = await loadRazorpay();
      const browser = window as RazorpayWindow;
      if (!loaded || !browser.Razorpay) {
        throw new Error("Payment checkout did not load. Check your connection and try again.");
      }

      const instance = new browser.Razorpay({
        key: checkout.keyId,
        subscription_id: checkout.subscriptionId,
        name: "Loyalty Rewards",
        description: `${plan.name} · monthly subscription`,
        prefill: checkout.prefill,
        theme: { color: "#9637a8" },
        handler: (result) => {
          void api.post("/shop/subscription/verify", {
            paymentId: result.razorpay_payment_id,
            subscriptionId: result.razorpay_subscription_id,
            signature: result.razorpay_signature,
          }).then(async () => {
            toast.success("Payment verified. Your subscription status is updating.");
            setBusyPlanId("");
            await refresh();
          }).catch((error: unknown) => {
            setBusyPlanId("");
            toast.error(apiError(error));
          });
        },
        modal: { ondismiss: () => setBusyPlanId("") },
      });
      instance.on("payment.failed", (result) => {
        toast.error(result.error?.description || "Payment was not completed.");
        setBusyPlanId("");
      });
      instance.open();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : apiError(error));
      setBusyPlanId("");
    }
  }

  async function cancelPlan() {
    if (!window.confirm("Cancel automatic renewal at the end of this billing period?")) return;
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

  if (query.isLoading) return <Skeleton className="h-48" />;
  if (query.isError) return <ErrorState message={apiError(query.error)} />;
  if (!query.data) return <ErrorState message="Subscription data could not be loaded." />;

  const current = query.data.current;
  const hasCurrent = Boolean(current && ["created", "authenticated", "active", "past_due"].includes(current.status));
  const blocksPlanChange = hasCurrent && current?.gateway === "razorpay" && current?.status !== "created";
  const billingRows = query.data.history.flatMap((item) => item.charges.length
    ? item.charges.map((charge) => [
        new Date(charge.paidAt).toLocaleDateString("en-IN"),
        item.planName,
        `${charge.currency} ${(charge.amount / 100).toLocaleString("en-IN")}`,
        <span className="capitalize">{charge.status}</span>,
        <span className="font-mono text-xs">{charge.paymentId}</span>,
      ])
    : [[
        new Date(item.createdAt).toLocaleDateString("en-IN"),
        item.planName,
        `${item.currency} ${item.amountMonthly.toLocaleString("en-IN")}`,
        <span className="capitalize">{item.status.replaceAll("_", " ")}</span>,
        "—",
      ]]
  );
  const featuredPlan = query.data.plans.reduce<Plan | null>((best, plan) => !best || plan.priceMonthly > best.priceMonthly ? plan : best, null);
  const formatMoney = (amount: number, currency = "INR") => new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency,
    maximumFractionDigits: 0,
  }).format(amount);
  const nextBilling = current?.currentPeriodEnd
    ? new Date(current.currentPeriodEnd).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" })
    : "–";

  return (
    <div className="shop-subscription-page">
      {showHeader && <ShopPageHero title="Subscription" description="Choose a plan and manage your shop’s recurring billing." image={subscriptionHero} imageAlt="Subscription calendar and crown" />}

      <section className="subscription-summary" aria-label="Subscription summary">
        <article className="subscription-summary-card summary-current">
          <span className="subscription-summary-icon"><CreditCard size={17} /></span>
          <span><small>Current Plan</small><strong>{hasCurrent && current ? current.planName : "No active plan"}</strong></span>
          {hasCurrent && current?.cancelAtCycleEnd && <i className="summary-cancelled">Ending</i>}
        </article>
        <article className="subscription-summary-card summary-cost">
          <span className="subscription-summary-icon"><Gift size={17} /></span>
          <span><small>Plan Cost</small><strong>{hasCurrent && current ? <>{formatMoney(current.amountMonthly, current.currency)}<em> / month</em></> : "–"}</strong></span>
        </article>
        <article className="subscription-summary-card summary-next">
          <span className="subscription-summary-icon"><RefreshCw size={17} /></span>
          <span><small>Next Billing</small><strong>{hasCurrent ? nextBilling : "–"}</strong></span>
        </article>
      </section>

      <div className="subscription-panels">
        <section className="subscription-panel available-plans-panel">
          <h2><Layers3 size={17} />Available Plans</h2>
          {!canManage && <p className="subscription-owner-note">Only the shop owner can change the billing plan.</p>}
          {query.data.plans.length ? <div className="subscription-plan-list">
            {query.data.plans.map((plan) => {
              const isCurrent = current?.planName === plan.name;
              const trialUsed = plan.trialDays > 0 && query.data.history.some((item) => item.planName === plan.name);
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
                <button type="button" onClick={() => void choosePlan(plan)} disabled={!canManage || busyPlanId !== "" || blocksPlanChange || isCurrent || trialUsed} className="subscription-plan-action">
                  {busyPlanId === plan._id ? <><Loader2 size={14} className="animate-spin" />Starting checkout…</> : isCurrent && current?.status === "created" ? "Retry checkout" : isCurrent ? "Current plan" : trialUsed ? "Trial used" : plan.trialDays > 0 ? "Start free trial" : plan.priceMonthly === 0 ? "Choose free plan" : <><Crown size={14} fill="currentColor" />Subscribe</>}
                </button>
              </article>;
            })}
          </div> : <div className="subscription-empty-plans">The platform administrator has not published a subscription plan yet.</div>}
        </section>

        <section className="subscription-panel billing-history-panel">
          <h2><History size={17} />Billing History</h2>
          {canManage && hasCurrent && current && !current.cancelAtCycleEnd && current.amountMonthly > 0 && <button type="button" onClick={() => void cancelPlan()} disabled={cancelling} className="subscription-cancel-action">{cancelling ? "Cancelling…" : "Cancel renewal"}</button>}
          {billingRows.length ? <div className="subscription-billing-table"><DataTable columns={["Date", "Plan", "Amount", "Status", "Payment reference"]} rows={billingRows} /></div> : <div className="subscription-history-empty"><img src={billingEmpty} alt="" /><h3>No billing history</h3><p>Payments and subscription changes will appear here.</p></div>}
        </section>
      </div>
    </div>
  );
}
