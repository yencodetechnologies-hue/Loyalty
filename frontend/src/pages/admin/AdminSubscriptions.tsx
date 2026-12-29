import { useState, type FormEvent } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Archive, Clock3, CreditCard, Crown, IndianRupee, List, Pencil, PlusCircle, Rocket, Star, Tag } from "lucide-react";
import { api, apiError } from "../../services/api";
import { DataTable } from "../../components/DataTable";
import { EmptyState, Input, PageHeader, Skeleton } from "../../components/ui";

const planIcons = [Star, Crown, Rocket];
const planEntitlementOptions = [
  { id: "staff_management", label: "Staff management" },
  { id: "report_exports", label: "Report exports" },
  { id: "offer_images", label: "Offer images" },
] as const;
const iconClass = "pointer-events-none absolute left-3 top-1/2 z-20 h-4 w-4 -translate-y-1/2 text-purple-800";
const inputWrapperClass = "relative [&_input]:!pl-10 [&_input]:!pr-3";

export function AdminSubscriptions() {
  const client = useQueryClient();
  const plansQuery = useQuery({
    queryKey: ["admin-plans"],
    queryFn: async () => (await api.get("/admin/plans")).data.data,
  });
  const subscriptionsQuery = useQuery({
    queryKey: ["admin-subscriptions", { limit: "50" }],
    queryFn: async () => (await api.get("/admin/subscriptions", { params: { limit: "50" } })).data.data,
  });
  const shopsQuery = useQuery({
    queryKey: ["admin-subscription-shops"],
    queryFn: async () => (await api.get("/admin/shops", { params: { page: 1, limit: "100" } })).data.data,
  });
  const [plan, setPlan] = useState({
    name: "",
    description: "",
    priceMonthly: "0",
    trialDays: "0",
    features: "",
    entitlements: [] as string[],
  });
  const [editingPlanId, setEditingPlanId] = useState<string | null>(null);
  const [shopId, setShopId] = useState("");
  const [planId, setPlanId] = useState("");
  const [durationMonths, setDurationMonths] = useState("1");
  const [assigning, setAssigning] = useState(false);

  async function savePlan(event: FormEvent) {
    event.preventDefault();
    try {
      const payload = {
        ...plan,
        priceMonthly: Number(plan.priceMonthly),
        trialDays: Number(plan.trialDays),
        features: plan.features.split(",").map((feature) => feature.trim()).filter(Boolean),
        entitlements: plan.entitlements,
        active: true,
      };
      if (editingPlanId) await api.put("/admin/plans/" + editingPlanId, payload);
      else await api.post("/admin/plans", payload);
      toast.success(editingPlanId ? "Plan updated" : "Plan created");
      setEditingPlanId(null);
      setPlan({ name: "", description: "", priceMonthly: "0", trialDays: "0", features: "", entitlements: [] });
      client.invalidateQueries({ queryKey: ["admin-plans"] });
    } catch (error) {
      toast.error(apiError(error));
    }
  }

  async function assignPlan(event: FormEvent) {
    event.preventDefault();
    if (!shopId || !planId) return;
    setAssigning(true);
    try {
      const response = await api.post("/admin/subscriptions/assign", {
        shopId,
        planId,
        durationMonths: Number(durationMonths),
      });
      toast.success(response.data.data.planName + " assigned to the selected shop");
      client.invalidateQueries({ queryKey: ["admin-subscriptions"] });
      setShopId("");
      setPlanId("");
    } catch (error) {
      toast.error(apiError(error));
    } finally {
      setAssigning(false);
    }
  }

  async function archivePlan(id: string, name: string) {
    if (!window.confirm("Archive the " + name + " plan? Shops already subscribed will keep their billing terms.")) return;
    try {
      await api.delete("/admin/plans/" + id);
      toast.success("Plan archived");
      client.invalidateQueries({ queryKey: ["admin-plans"] });
    } catch (error) {
      toast.error(apiError(error));
    }
  }

  function editPlan(item: {
    _id: string;
    name: string;
    description: string;
    priceMonthly: number;
    trialDays?: number;
    features?: string[];
    entitlements?: string[];
  }) {
    setEditingPlanId(item._id);
    setPlan({
      name: item.name,
      description: item.description,
      priceMonthly: String(item.priceMonthly),
      trialDays: String(item.trialDays ?? 0),
      features: (item.features ?? []).join(", "),
      entitlements: item.entitlements ?? [],
    });
  }

  if (plansQuery.isLoading) return <Skeleton className="h-40" />;

  return (
    <div className="mx-auto w-full max-w-[1500px] space-y-4 pb-6">
      <PageHeader title="Subscription" subtitle="Manage subscription plans and shop billing." />

      <section className="rounded-2xl border border-purple-100 bg-white/90 p-4 shadow-[0_5px_15px_rgba(126,50,150,0.08)]">
        <div className="mb-3 flex items-center gap-2.5">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-fuchsia-100 text-fuchsia-700"><Crown size={19} strokeWidth={2.7} /></div>
          <h2 className="text-lg font-extrabold tracking-tight text-[#351044]">Subscription plans</h2>
        </div>
        {plansQuery.isError && <p className="mb-3 text-sm text-red-600">{apiError(plansQuery.error)}</p>}
        <div className="grid gap-3 md:grid-cols-3">
          {(plansQuery.data ?? []).map((item: {
            _id: string;
            name: string;
            priceMonthly: number;
            trialDays?: number;
            description: string;
            features?: string[];
            entitlements?: string[];
            active?: boolean;
          }, index: number) => {
            const PlanIcon = planIcons[index % planIcons.length];
            return (
              <article key={item._id} className={"flex min-h-[90px] items-start gap-3 rounded-xl border p-3 shadow-[0_3px_8px_rgba(126,50,150,0.07)] " + (item.active === false ? "border-slate-200 bg-slate-50 opacity-70" : "border-purple-200 bg-gradient-to-br from-white to-fuchsia-50")}>
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-pink-100 text-fuchsia-600"><PlanIcon size={21} strokeWidth={2.7} /></div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-2">
                    <div><p className="text-base font-extrabold text-[#351044]">{item.name}</p>{item.active === false && <span className="text-[10px] font-bold uppercase tracking-wide text-slate-500">Archived</span>}</div>
                    <div className="flex shrink-0 gap-1">
                      <button type="button" aria-label={"Edit " + item.name + " plan"} onClick={() => editPlan(item)} className="rounded-md p-1.5 text-purple-700 hover:bg-purple-100"><Pencil size={14} /></button>
                      {item.active !== false && <button type="button" aria-label={"Archive " + item.name + " plan"} onClick={() => void archivePlan(item._id, item.name)} className="rounded-md p-1.5 text-rose-600 hover:bg-rose-50"><Archive size={14} /></button>}
                    </div>
                  </div>
                  <p className="mt-0.5 text-xs text-purple-700">{item.description}</p>
                  <p className="mt-1 text-xl font-extrabold text-purple-900">{item.trialDays ? item.trialDays + "-day free trial" : <>₹{item.priceMonthly}<span className="text-xs font-semibold">/month</span></>}</p>
                  {!!item.features?.length && <p className="mt-1 text-[11px] leading-4 text-slate-600">{item.features.join(" · ")}</p>}
                  {!!item.entitlements?.length && <p className="mt-1 text-[10px] font-semibold text-purple-700">Includes: {item.entitlements.map((id) => planEntitlementOptions.find((option) => option.id === id)?.label ?? id).join(" · ")}</p>}
                </div>
              </article>
            );
          })}
        </div>

        <form onSubmit={savePlan} className="mt-3 grid gap-2.5 md:grid-cols-[1fr_1.2fr_0.9fr_0.7fr_1.2fr_auto]">
          <div className={inputWrapperClass}><Tag className={iconClass} /><Input placeholder="Plan name" value={plan.name} onChange={(event) => setPlan({ ...plan, name: event.target.value })} required /></div>
          <div className={inputWrapperClass}><List className={iconClass} /><Input placeholder="Description" value={plan.description} onChange={(event) => setPlan({ ...plan, description: event.target.value })} /></div>
          <div className={inputWrapperClass}><IndianRupee className={iconClass} /><Input type="number" placeholder="Monthly price" value={plan.priceMonthly} onChange={(event) => setPlan({ ...plan, priceMonthly: event.target.value })} min="0" /></div>
          <div className={inputWrapperClass}><Clock3 className={iconClass} /><Input type="number" placeholder="Trial days" aria-label="Trial days" value={plan.trialDays} onChange={(event) => setPlan({ ...plan, trialDays: event.target.value })} min="0" max="365" /></div>
          <Input placeholder="Features, comma-separated" value={plan.features} onChange={(event) => setPlan({ ...plan, features: event.target.value })} />
          <fieldset className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-lg border border-purple-100 px-3 py-2 text-[11px] text-purple-900 md:col-span-2">
            <legend className="px-1 font-bold">Plan access</legend>
            {planEntitlementOptions.map((option) => <label key={option.id} className="inline-flex items-center gap-1.5 whitespace-nowrap"><input type="checkbox" checked={plan.entitlements.includes(option.id)} onChange={(event) => setPlan((current) => ({ ...current, entitlements: event.target.checked ? [...current.entitlements, option.id] : current.entitlements.filter((item) => item !== option.id) }))} className="accent-purple-700" />{option.label}</label>)}
          </fieldset>
          <button type="submit" className="flex h-9 items-center justify-center gap-2 rounded-lg bg-gradient-to-r from-fuchsia-700 to-purple-800 px-3 text-xs font-bold text-white shadow-md transition hover:-translate-y-0.5"><PlusCircle size={15} />{editingPlanId ? "Save plan" : "Add plan"}</button>
          {editingPlanId && <button type="button" onClick={() => { setEditingPlanId(null); setPlan({ name: "", description: "", priceMonthly: "0", trialDays: "0", features: "", entitlements: [] }); }} className="h-9 rounded-lg border border-purple-200 px-3 text-xs font-bold text-purple-800 hover:bg-purple-50">Cancel edit</button>}
        </form>
      </section>

      <section className="rounded-2xl border border-purple-100 bg-white/90 p-4 shadow-[0_5px_15px_rgba(126,50,150,0.08)]">
        <div className="mb-3 flex items-center gap-2.5">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-fuchsia-100 text-purple-700"><CreditCard size={19} /></div>
          <div><h2 className="text-lg font-extrabold text-[#351044]">Assign a plan to a shop</h2><p className="text-xs text-slate-500">This assignment applies only to the selected shop.</p></div>
        </div>
        <form onSubmit={assignPlan} className="grid gap-2.5 md:grid-cols-[1.4fr_1fr_0.7fr_auto]">
          <select required value={shopId} onChange={(event) => setShopId(event.target.value)} className="h-9 rounded-lg border border-purple-200 bg-white px-3 text-xs text-[#351044]">
            <option value="">Choose shop</option>
            {(shopsQuery.data?.items ?? []).map((shop: { _id: string; name: string; city?: string }) => <option key={shop._id} value={shop._id}>{shop.name}{shop.city ? " · " + shop.city : ""}</option>)}
          </select>
          <select required value={planId} onChange={(event) => setPlanId(event.target.value)} className="h-9 rounded-lg border border-purple-200 bg-white px-3 text-xs text-[#351044]">
            <option value="">Choose plan</option>
            {(plansQuery.data ?? []).filter((item: { active?: boolean }) => item.active !== false).map((item: { _id: string; name: string; trialDays?: number; priceMonthly: number }) => <option key={item._id} value={item._id}>{item.name}{item.trialDays ? " · " + item.trialDays + " days" : " · ₹" + item.priceMonthly + "/month"}</option>)}
          </select>
          <Input aria-label="Assignment duration in months" type="number" min="1" max="24" value={durationMonths} onChange={(event) => setDurationMonths(event.target.value)} />
          <button type="submit" disabled={assigning || shopsQuery.isLoading} className="flex h-9 items-center justify-center gap-2 rounded-lg bg-gradient-to-r from-fuchsia-700 to-purple-800 px-4 text-xs font-bold text-white disabled:opacity-50">{assigning ? "Assigning…" : "Assign plan"}</button>
        </form>
        <p className="mt-2 text-[10px] text-slate-500">Free trials use their configured trial days. Other assignments remain active for the selected number of months.</p>
      </section>

      <section className="rounded-2xl border border-purple-100 bg-white/90 p-4 shadow-[0_5px_15px_rgba(126,50,150,0.08)]">
        <h2 className="mb-3 text-lg font-extrabold text-[#351044]">Shop subscriptions</h2>
        {subscriptionsQuery.data?.items?.length ? (
          <DataTable columns={["Shop", "Plan", "Monthly price", "Status", "Period ends", "Source", "Payments"]} rows={subscriptionsQuery.data.items.map((item: {
            shopId?: { name?: string };
            planName: string;
            amountMonthly: number;
            currency: string;
            status: string;
            gateway?: string;
            currentPeriodEnd?: string;
            charges?: Array<{ paymentId: string }>;
          }) => [
            <span className="font-semibold text-purple-950">{item.shopId?.name ?? "Shop"}</span>,
            item.planName,
            item.currency + " " + item.amountMonthly.toLocaleString("en-IN"),
            <span className="capitalize">{item.status.replaceAll("_", " ")}</span>,
            item.currentPeriodEnd ? new Date(item.currentPeriodEnd).toLocaleDateString("en-IN") : "—",
            item.gateway === "admin" ? "Admin assigned" : item.gateway === "razorpay" ? "Razorpay" : "Free plan",
            String(item.charges?.length ?? 0),
          ])} />
        ) : subscriptionsQuery.isLoading ? <Skeleton className="h-20" /> : <EmptyState title="No subscriptions yet" body="Shop subscriptions will appear here after a shop selects a plan." />}
      </section>
    </div>
  );
}
