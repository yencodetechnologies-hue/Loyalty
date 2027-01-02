import { useState, type FormEvent } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Archive, Check, Clock3, CreditCard, Crown, Layers3, Pencil, Plus, Rocket, Star, Store } from "lucide-react";
import { api, apiError } from "../../services/api";
import { DataTable } from "../../components/DataTable";
import { EmptyState, Input, Skeleton } from "../../components/ui";
import { ShopPageHero } from "../../components/ShopPageHero";
import subscriptionHero from "../../assets/adminsettings.png";
import "./AdminSubscriptions.css";

const planIcons = [Star, Crown, Rocket];
const planEntitlementOptions = [
  { id: "staff_management", label: "Staff management" },
  { id: "report_exports", label: "Report exports" },
  { id: "offer_images", label: "Offer images" },
] as const;

export function AdminSubscriptions() {
  const client = useQueryClient();
  const plansQuery = useQuery({ queryKey: ["admin-plans"], queryFn: async () => (await api.get("/admin/plans")).data.data });
  const subscriptionsQuery = useQuery({
    queryKey: ["admin-subscriptions", { limit: "50" }],
    queryFn: async () => (await api.get("/admin/subscriptions", { params: { limit: "50" } })).data.data,
  });
  const shopsQuery = useQuery({
    queryKey: ["admin-subscription-shops"],
    queryFn: async () => (await api.get("/admin/shops", { params: { page: 1, limit: "100" } })).data.data,
  });
  const [plan, setPlan] = useState({ name: "", description: "", priceMonthly: "0", trialDays: "0", features: "", entitlements: [] as string[] });
  const [editingPlanId, setEditingPlanId] = useState<string | null>(null);
  const [shopId, setShopId] = useState("");
  const [planId, setPlanId] = useState("");
  const [durationMonths, setDurationMonths] = useState("1");
  const [assigning, setAssigning] = useState(false);

  async function savePlan(event: FormEvent) {
    event.preventDefault();
    try {
      const payload = { ...plan, priceMonthly: Number(plan.priceMonthly), trialDays: Number(plan.trialDays), features: plan.features.split(",").map((feature) => feature.trim()).filter(Boolean), entitlements: plan.entitlements, active: true };
      if (editingPlanId) await api.put("/admin/plans/" + editingPlanId, payload);
      else await api.post("/admin/plans", payload);
      toast.success(editingPlanId ? "Plan updated" : "Plan created");
      setEditingPlanId(null);
      setPlan({ name: "", description: "", priceMonthly: "0", trialDays: "0", features: "", entitlements: [] });
      client.invalidateQueries({ queryKey: ["admin-plans"] });
    } catch (error) { toast.error(apiError(error)); }
  }

  async function assignPlan(event: FormEvent) {
    event.preventDefault();
    if (!shopId || !planId) return;
    setAssigning(true);
    try {
      const response = await api.post("/admin/subscriptions/assign", { shopId, planId, durationMonths: Number(durationMonths) });
      toast.success(response.data.data.planName + " assigned to the selected shop");
      client.invalidateQueries({ queryKey: ["admin-subscriptions"] });
      setShopId("");
      setPlanId("");
    } catch (error) { toast.error(apiError(error)); }
    finally { setAssigning(false); }
  }

  async function archivePlan(id: string, name: string) {
    if (!window.confirm("Archive the " + name + " plan? Shops already subscribed will keep their billing terms.")) return;
    try {
      await api.delete("/admin/plans/" + id);
      toast.success("Plan archived");
      client.invalidateQueries({ queryKey: ["admin-plans"] });
    } catch (error) { toast.error(apiError(error)); }
  }

  function editPlan(item: { _id: string; name: string; description: string; priceMonthly: number; trialDays?: number; features?: string[]; entitlements?: string[] }) {
    setEditingPlanId(item._id);
    setPlan({ name: item.name, description: item.description, priceMonthly: String(item.priceMonthly), trialDays: String(item.trialDays ?? 0), features: (item.features ?? []).join(", "), entitlements: item.entitlements ?? [] });
  }

  if (plansQuery.isLoading) return <Skeleton className="h-40" />;
  const planItems = (plansQuery.data ?? []) as Array<{ _id: string; name: string; priceMonthly: number; trialDays?: number; description: string; features?: string[]; entitlements?: string[]; active?: boolean }>;
  const activePlans = planItems.filter((item) => item.active !== false);
  const availableShops = (shopsQuery.data?.items ?? []) as Array<{ _id: string; name: string; city?: string }>;

  return <div className="admin-subscriptions-page">
    <ShopPageHero title="Subscription" description="Manage subscription plans and shop billing." image={subscriptionHero} imageAlt="Subscription plan illustration" />

    <section className="admin-subscription-section">
      <header className="admin-subscription-heading"><span><Crown size={17} /></span><h2>Subscription Plans</h2></header>
      {plansQuery.isError && <p className="admin-subscription-error">{apiError(plansQuery.error)}</p>}
      <div className="admin-plan-grid">{planItems.map((item, index) => {
        const PlanIcon = planIcons[index % planIcons.length];
        return <article key={item._id} className={`admin-plan-card ${item.active === false ? "is-archived" : ""}`}>
          <span className="admin-plan-icon"><PlanIcon size={18} /></span>
          <div className="admin-plan-content"><div className="admin-plan-title"><h3>{item.name}</h3><div><button type="button" aria-label={`Edit ${item.name} plan`} title="Edit plan" onClick={() => editPlan(item)}><Pencil size={13} /></button>{item.active !== false && <button type="button" aria-label={`Archive ${item.name} plan`} title="Archive plan" onClick={() => void archivePlan(item._id, item.name)}><Archive size={13} /></button>}</div></div>
            {item.active === false && <small className="admin-plan-archived-label">Archived</small>}
            <p className="admin-plan-description">{item.description}</p>
            <p className="admin-plan-price">{item.trialDays ? `${item.trialDays}-day free trial` : <>₹{item.priceMonthly.toLocaleString("en-IN")}<small>/month</small></>}</p>
            <div className="admin-plan-features">{(item.entitlements ?? []).map((id) => <span key={id}><Check size={10} />{planEntitlementOptions.find((option) => option.id === id)?.label ?? id}</span>)}</div>
          </div>
        </article>;
      })}</div>

      <form onSubmit={savePlan} className="admin-subscription-form">
        <label><b>Plan Name<em>*</em></b><Input placeholder="e.g., Premium" value={plan.name} onChange={(event) => setPlan({ ...plan, name: event.target.value })} required /></label>
        <label><b>Price (₹)<em>*</em></b><Input type="number" value={plan.priceMonthly} onChange={(event) => setPlan({ ...plan, priceMonthly: event.target.value })} min="0" required /></label>
        <label><b>Trial Days</b><Input type="number" value={plan.trialDays} onChange={(event) => setPlan({ ...plan, trialDays: event.target.value })} min="0" max="365" /></label>
        <label><b>Description</b><Input placeholder="Plan description..." value={plan.description} onChange={(event) => setPlan({ ...plan, description: event.target.value })} /></label>
        <label><b>Features</b><Input placeholder="Comma-separated" value={plan.features} onChange={(event) => setPlan({ ...plan, features: event.target.value })} /></label>
        <fieldset><legend>Plan Access</legend>{planEntitlementOptions.map((option) => <label key={option.id}><input type="checkbox" checked={plan.entitlements.includes(option.id)} onChange={(event) => setPlan((current) => ({ ...current, entitlements: event.target.checked ? [...current.entitlements, option.id] : current.entitlements.filter((item) => item !== option.id) }))} />{option.label}</label>)}</fieldset>
        <button className="admin-subscription-submit" type="submit"><Plus size={14} />{editingPlanId ? "Save Plan" : "Add Plan"}</button>
        {editingPlanId && <button type="button" className="admin-subscription-cancel" onClick={() => { setEditingPlanId(null); setPlan({ name: "", description: "", priceMonthly: "0", trialDays: "0", features: "", entitlements: [] }); }}>Cancel</button>}
      </form>
    </section>

    <section className="admin-subscription-section admin-assign-section">
      <header className="admin-subscription-heading"><span><Store size={17} /></span><div><h2>Assign a Plan to a Shop</h2><p>This assignment applies only to the selected shop.</p></div></header>
      <form onSubmit={assignPlan} className="admin-assign-form">
        <label><b>Choose Shop<em>*</em></b><select required value={shopId} onChange={(event) => setShopId(event.target.value)}><option value="">Select shop</option>{availableShops.map((item) => <option key={item._id} value={item._id}>{item.name}{item.city ? ` · ${item.city}` : ""}</option>)}</select></label>
        <label><b>Choose Plan<em>*</em></b><select required value={planId} onChange={(event) => setPlanId(event.target.value)}><option value="">Select plan</option>{activePlans.map((item) => <option key={item._id} value={item._id}>{item.name}{item.trialDays ? ` · ${item.trialDays} days` : ` · ₹${item.priceMonthly}/month`}</option>)}</select></label>
        <label><b>Duration (Months)<em>*</em></b><Input aria-label="Assignment duration in months" type="number" min="1" max="24" value={durationMonths} onChange={(event) => setDurationMonths(event.target.value)} required /></label>
        <button className="admin-subscription-submit" type="submit" disabled={assigning || shopsQuery.isLoading}><CreditCard size={14} />{assigning ? "Assigning..." : "Assign Plan"}</button>
      </form>
      <p className="admin-subscription-note"><Clock3 size={12} />Free trials use their configured trial days. Other assignments remain active for the selected number of months.</p>
    </section>

    <section className="admin-subscription-section">
      <header className="admin-subscription-heading"><span><Layers3 size={17} /></span><div><h2>Shop Subscriptions</h2><p>Assigned shop subscriptions will appear here.</p></div></header>
      {subscriptionsQuery.data?.items?.length ? <div className="admin-subscription-table"><DataTable columns={["Shop", "Plan", "Monthly price", "Status", "Period ends", "Source", "Payments"]} rows={subscriptionsQuery.data.items.map((item: { shopId?: { name?: string }; planName: string; amountMonthly: number; currency: string; status: string; gateway?: string; currentPeriodEnd?: string; charges?: Array<{ paymentId: string }> }) => [<span className="font-semibold text-purple-950">{item.shopId?.name ?? "Shop"}</span>, item.planName, item.currency + " " + item.amountMonthly.toLocaleString("en-IN"), <span className="capitalize">{item.status.replaceAll("_", " ")}</span>, item.currentPeriodEnd ? new Date(item.currentPeriodEnd).toLocaleDateString("en-IN") : "—", item.gateway === "admin" ? "Admin assigned" : item.gateway === "razorpay" ? "Razorpay" : "Free plan", String(item.charges?.length ?? 0)])} /></div> : subscriptionsQuery.isLoading ? <Skeleton className="h-16" /> : <div className="admin-subscription-empty"><span><CreditCard size={30} /></span><b>No subscriptions yet</b><p>Assigned shop subscriptions will appear here.</p></div>}
    </section>
  </div>;
}
