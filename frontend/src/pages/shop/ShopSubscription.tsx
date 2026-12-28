import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { BadgeCheck, CreditCard, Loader2, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { api, apiError } from "../../services/api";
import { EmptyState, ErrorState, PageHeader, Skeleton } from "../../components/ui";
import { DataTable } from "../../components/DataTable";
import { useAuth } from "../../context/AuthContext";

type Plan = {
  _id: string;
  name: string;
  description: string;
  priceMonthly: number;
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
  gateway: "razorpay" | "free";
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
  const blocksPlanChange = hasCurrent && current?.gateway !== "free" && current?.status !== "created";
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

  return (
    <div className="space-y-5">
      {showHeader && <PageHeader title="Subscription" subtitle="Choose a plan and manage your shop’s recurring billing." />}

      {hasCurrent && current && (
        <section className="rounded-2xl border border-purple-200 bg-white p-5 shadow-sm">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="flex items-start gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-purple-100 text-purple-700"><BadgeCheck size={21} /></span>
              <div>
                <h2 className="font-bold text-[#351044]">Current plan: {current.planName}</h2>
                <p className="mt-1 text-sm text-slate-600">₹{current.amountMonthly.toLocaleString("en-IN")}/month · {current.status.replaceAll("_", " ")}</p>
                {current.currentPeriodEnd && <p className="mt-1 text-xs text-slate-500">Current period ends {new Date(current.currentPeriodEnd).toLocaleDateString("en-IN")}</p>}
                {current.cancelAtCycleEnd && <p className="mt-1 text-xs font-semibold text-amber-700">Renewal is cancelled for the next cycle.</p>}
              </div>
            </div>
            {canManage && !current.cancelAtCycleEnd && current.amountMonthly > 0 && (
              <button type="button" onClick={() => void cancelPlan()} disabled={cancelling} className="min-h-10 rounded-lg border border-rose-200 px-4 text-sm font-semibold text-rose-700 hover:bg-rose-50 disabled:opacity-60">
                {cancelling ? "Cancelling…" : "Cancel renewal"}
              </button>
            )}
          </div>
        </section>
      )}

      <section>
        <div className="mb-3 flex items-center gap-2 text-[#351044]"><CreditCard size={19} /><h2 className="text-lg font-extrabold">Available plans</h2></div>
        {!canManage && <p className="mb-3 text-sm text-slate-600">Only the shop owner can change the billing plan.</p>}
        {query.data.plans.length ? (
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {query.data.plans.map((plan) => {
              const isCurrent = current?.planName === plan.name;
              return (
                <article key={plan._id} className={`flex min-h-56 flex-col rounded-2xl border bg-white p-5 shadow-sm ${isCurrent ? "border-purple-400 ring-2 ring-purple-100" : "border-purple-100"}`}>
                  <div>
                    <h3 className="text-lg font-extrabold text-[#351044]">{plan.name}</h3>
                    <p className="mt-1 text-sm text-slate-600">{plan.description}</p>
                    <p className="mt-4 text-2xl font-extrabold text-purple-800">₹{plan.priceMonthly.toLocaleString("en-IN")}<span className="ml-1 text-sm font-semibold text-slate-500">/month</span></p>
                  </div>
                  {plan.features.length > 0 && <ul className="mt-4 space-y-2 text-sm text-slate-700">{plan.features.map((feature) => <li key={feature} className="flex items-start gap-2"><ShieldCheck size={16} className="mt-0.5 shrink-0 text-emerald-600" />{feature}</li>)}</ul>}
                  {plan.entitlements?.length > 0 && <p className="mt-3 text-xs font-semibold text-purple-700">Includes: {plan.entitlements.map((id) => ({ staff_management: "Staff management", report_exports: "Report exports", offer_images: "Offer images" }[id] ?? id)).join(" · ")}</p>}
                  <button type="button" onClick={() => void choosePlan(plan)} disabled={!canManage || busyPlanId !== "" || blocksPlanChange} className="mt-auto flex min-h-11 items-center justify-center gap-2 rounded-lg bg-gradient-to-r from-fuchsia-700 to-purple-800 px-4 py-2 text-sm font-bold text-white hover:brightness-105 disabled:cursor-not-allowed disabled:opacity-50">
                    {busyPlanId === plan._id ? <><Loader2 size={16} className="animate-spin" /> Starting checkout…</> : isCurrent && current?.status === "created" ? "Retry checkout" : isCurrent ? "Current plan" : plan.priceMonthly === 0 ? "Choose free plan" : "Subscribe"}
                  </button>
                </article>
              );
            })}
          </div>
        ) : <EmptyState title="No plans available" body="The platform administrator has not published a subscription plan yet." />}
      </section>

      <section>
        <h2 className="mb-3 text-lg font-extrabold text-[#351044]">Billing history</h2>
        {billingRows.length ? <DataTable columns={["Date", "Plan", "Amount", "Status", "Payment reference"]} rows={billingRows} /> : <EmptyState title="No billing history" body="Payments and subscription changes will appear here." />}
      </section>
    </div>
  );
}
