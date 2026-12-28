import { useState, type FormEvent } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  Settings as SettingsIcon,
  Store,
  Mail,
  Phone,
  QrCode,
  MapPin,
  Save,
  Crown,
  Star,
  Rocket,
  Tag,
  List,
  IndianRupee,
  PlusCircle,
  Pencil,
  Archive,
  Users,
  CreditCard,
} from "lucide-react";

import { api, apiError } from "../../services/api";
import {
  EmptyState,
  Field,
  Input,
  PageHeader,
  Skeleton,
} from "../../components/ui";
import { DataTable } from "../../components/DataTable";

function useList(
  key: string,
  url: string,
  params?: Record<string, string>
) {
  return useQuery({
    queryKey: [key, params],
    queryFn: async () => (await api.get(url, { params })).data.data,
  });
}

const planIcons = [Star, Crown, Rocket];
const planEntitlementOptions = [
  { id: "staff_management", label: "Staff management" },
  { id: "report_exports", label: "Report exports" },
  { id: "offer_images", label: "Offer images" },
] as const;

const iconClass =
  "pointer-events-none absolute left-3 top-1/2 z-20 h-4 w-4 -translate-y-1/2 text-purple-800";

const inputWrapperClass =
  "relative [&_input]:!pl-10 [&_input]:!pr-3";

export function AdminSettings() {
  const client = useQueryClient();

  const query = useQuery({
    queryKey: ["admin-settings"],
    queryFn: async () =>
      (await api.get("/admin/settings")).data.data,
  });

  const owners = useList("admin-owners", "/admin/owners", {
    limit: "20",
  });
  const subscriptions = useList("admin-subscriptions", "/admin/subscriptions", {
    limit: "20",
  });

  const [form, setForm] = useState<
    Record<string, string | number | boolean> | null
  >(null);

  const [plan, setPlan] = useState({
    name: "",
    description: "",
    priceMonthly: "0",
    features: "",
    entitlements: [] as string[],
  });
  const [editingPlanId, setEditingPlanId] = useState<string | null>(null);

  if (query.isLoading) {
    return <Skeleton className="h-40" />;
  }

  const settings = form ?? query.data?.settings ?? {};

  async function save(event: FormEvent) {
    event.preventDefault();

    try {
      await api.put("/admin/settings", {
        brandName: settings.brandName,
        supportEmail: settings.supportEmail,
        supportPhone: settings.supportPhone,
        qrTtlSeconds: Number(settings.qrTtlSeconds),
        maintenanceMode: Boolean(settings.maintenanceMode),
        defaultCountry: settings.defaultCountry,
      });

      toast.success("Settings saved");

      client.invalidateQueries({
        queryKey: ["admin-settings"],
      });
    } catch (error) {
      toast.error(apiError(error));
    }
  }

  async function addPlan(event: FormEvent) {
    event.preventDefault();

    try {
      const payload = {
        ...plan,
        priceMonthly: Number(plan.priceMonthly),
        features: plan.features.split(",").map((feature) => feature.trim()).filter(Boolean),
        entitlements: plan.entitlements,
        active: true,
      };
      if (editingPlanId) {
        await api.put(`/admin/plans/${editingPlanId}`, payload);
      } else {
        await api.post("/admin/plans", payload);
      }

      toast.success(editingPlanId ? "Plan updated" : "Plan created");

      setPlan({
        name: "",
        description: "",
        priceMonthly: "0",
        features: "",
        entitlements: [],
      });
      setEditingPlanId(null);

      client.invalidateQueries({
        queryKey: ["admin-settings"],
      });
    } catch (error) {
      toast.error(apiError(error));
    }
  }

  async function archivePlan(id: string, name: string) {
    if (!window.confirm(`Archive the ${name} plan? Shops already subscribed will keep their billing terms.`)) return;
    try {
      await api.delete(`/admin/plans/${id}`);
      toast.success("Plan archived");
      client.invalidateQueries({ queryKey: ["admin-settings"] });
    } catch (error) {
      toast.error(apiError(error));
    }
  }

  function startEditing(item: {
    _id: string;
    name: string;
    description: string;
    priceMonthly: number;
    features?: string[];
    entitlements?: string[];
  }) {
    setEditingPlanId(item._id);
    setPlan({
      name: item.name,
      description: item.description,
      priceMonthly: String(item.priceMonthly),
      features: (item.features ?? []).join(", "),
      entitlements: item.entitlements ?? [],
    });
  }

  return (
    <div className="mx-auto w-full max-w-[1500px] space-y-4 pb-6">
      <PageHeader
        title="Settings"
        subtitle="Platform identity, QR lifetime, and live subscription plans."
      />

      {/* Platform identity */}
      <section className="rounded-2xl border border-purple-100 bg-white/90 p-4 shadow-[0_5px_15px_rgba(126,50,150,0.08)] md:p-5">
        <div className="mb-4 flex items-center gap-2.5">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-fuchsia-100 text-purple-700">
            <SettingsIcon size={19} strokeWidth={2.7} />
          </div>

          <h2 className="text-lg font-extrabold tracking-tight text-[#351044]">
            Platform identity
          </h2>
        </div>

        <form onSubmit={save}>
          <div className="grid gap-x-6 gap-y-3 md:grid-cols-2">
            <Field label="Brand name">
              <div className={inputWrapperClass}>
                <Store className={iconClass} />

                <Input
                  value={String(settings.brandName ?? "")}
                  onChange={(e) =>
                    setForm({
                      ...settings,
                      brandName: e.target.value,
                    })
                  }
                />
              </div>
            </Field>

            <Field label="Support email">
              <div className={inputWrapperClass}>
                <Mail className={iconClass} />

                <Input
                  value={String(settings.supportEmail ?? "")}
                  onChange={(e) =>
                    setForm({
                      ...settings,
                      supportEmail: e.target.value,
                    })
                  }
                />
              </div>
            </Field>

            <Field label="Support phone">
              <div className={inputWrapperClass}>
                <Phone className={iconClass} />

                <Input
                  value={String(settings.supportPhone ?? "")}
                  onChange={(e) =>
                    setForm({
                      ...settings,
                      supportPhone: e.target.value,
                    })
                  }
                />
              </div>
            </Field>

            <Field label="QR lifetime (seconds)">
              <div className={inputWrapperClass}>
                <QrCode className={iconClass} />

                <Input
                  type="number"
                  value={String(settings.qrTtlSeconds ?? 60)}
                  onChange={(e) =>
                    setForm({
                      ...settings,
                      qrTtlSeconds: e.target.value,
                    })
                  }
                />
              </div>
            </Field>

            <Field label="Default country">
              <div className={inputWrapperClass}>
                <MapPin className={iconClass} />

                <Input
                  value={String(settings.defaultCountry ?? "")}
                  onChange={(e) =>
                    setForm({
                      ...settings,
                      defaultCountry: e.target.value,
                    })
                  }
                />
              </div>
            </Field>

            <label className="mt-5 flex min-h-9 cursor-pointer items-center gap-2.5 rounded-lg border border-purple-100 bg-fuchsia-50 px-3 text-xs font-semibold text-purple-950">
              <input
                type="checkbox"
                checked={Boolean(settings.maintenanceMode)}
                onChange={(e) =>
                  setForm({
                    ...settings,
                    maintenanceMode: e.target.checked,
                  })
                }
                className="h-4 w-4 accent-purple-700"
              />
              Maintenance mode
            </label>
          </div>

          <button
            type="submit"
            className="mt-4 inline-flex h-9 items-center gap-2 rounded-lg bg-gradient-to-r from-fuchsia-700 to-purple-800 px-4 text-xs font-bold text-white shadow-[0_4px_10px_rgba(126,30,150,0.20)] transition hover:-translate-y-0.5 hover:shadow-md"
          >
            <Save size={15} />
            Save settings
          </button>
        </form>
      </section>

      {/* Subscription plans */}
      <section className="rounded-2xl border border-purple-100 bg-white/90 p-4 shadow-[0_5px_15px_rgba(126,50,150,0.08)]">
        <div className="mb-3 flex items-center gap-2.5">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-fuchsia-100 text-fuchsia-700">
            <Crown size={19} strokeWidth={2.7} />
          </div>

          <h2 className="text-lg font-extrabold tracking-tight text-[#351044]">
            Subscription plans
          </h2>
        </div>

        <div className="grid gap-3 md:grid-cols-3">
          {(query.data?.plans ?? []).map(
            (
              item: {
                _id: string;
                name: string;
                priceMonthly: number;
                description: string;
                features?: string[];
                entitlements?: string[];
                active?: boolean;
              },
              index: number
            ) => {
              const PlanIcon = planIcons[index % planIcons.length];

              return (
                <div
                  key={item._id}
                  className={`flex min-h-[90px] items-start gap-3 rounded-xl border p-3 shadow-[0_3px_8px_rgba(126,50,150,0.07)] ${item.active === false ? "border-slate-200 bg-slate-50 opacity-70" : "border-purple-200 bg-gradient-to-br from-white to-fuchsia-50"}`}
                >
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-pink-100 text-fuchsia-600">
                    <PlanIcon size={21} strokeWidth={2.7} />
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-base font-extrabold text-[#351044]">{item.name}</p>
                        {item.active === false && <span className="text-[10px] font-bold uppercase tracking-wide text-slate-500">Archived</span>}
                      </div>
                      <div className="flex shrink-0 gap-1">
                        <button type="button" aria-label={`Edit ${item.name} plan`} onClick={() => startEditing(item)} className="rounded-md p-1.5 text-purple-700 hover:bg-purple-100"><Pencil size={14} /></button>
                        {item.active !== false && <button type="button" aria-label={`Archive ${item.name} plan`} onClick={() => void archivePlan(item._id, item.name)} className="rounded-md p-1.5 text-rose-600 hover:bg-rose-50"><Archive size={14} /></button>}
                      </div>
                    </div>

                    <p className="mt-0.5 text-xs text-purple-700">
                      {item.description}
                    </p>

                    <p className="mt-1 text-xl font-extrabold text-purple-900">
                      ₹{item.priceMonthly}
                      <span className="text-xs font-semibold">/month</span>
                    </p>
                    {item.features?.length ? <p className="mt-1 text-[11px] leading-4 text-slate-600">{item.features.join(" · ")}</p> : null}
                    {item.entitlements?.length ? <p className="mt-1 text-[10px] font-semibold text-purple-700">Includes: {item.entitlements.map((id) => planEntitlementOptions.find((option) => option.id === id)?.label ?? id).join(" · ")}</p> : null}
                  </div>
                </div>
              );
            }
          )}
        </div>

        <form
          onSubmit={addPlan}
          className="mt-3 grid gap-2.5 md:grid-cols-[1fr_1.2fr_0.9fr_1.2fr_auto]"
        >
          <div className={inputWrapperClass}>
            <Tag className={iconClass} />

            <Input
              placeholder="Plan name"
              value={plan.name}
              onChange={(e) =>
                setPlan({ ...plan, name: e.target.value })
              }
              required
            />
          </div>

          <div className={inputWrapperClass}>
            <List className={iconClass} />

            <Input
              placeholder="Description"
              value={plan.description}
              onChange={(e) =>
                setPlan({ ...plan, description: e.target.value })
              }
            />
          </div>

          <div className={inputWrapperClass}>
            <IndianRupee className={iconClass} />

            <Input
              type="number"
              placeholder="Monthly price"
              value={plan.priceMonthly}
              onChange={(e) =>
                setPlan({
                  ...plan,
                  priceMonthly: e.target.value,
                })
              }
              min="0"
            />
          </div>

          <Input
            placeholder="Features, comma-separated"
            value={plan.features}
            onChange={(e) => setPlan({ ...plan, features: e.target.value })}
          />

          <fieldset className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-lg border border-purple-100 px-3 py-2 text-[11px] text-purple-900 md:col-span-2">
            <legend className="px-1 font-bold">Plan access</legend>
            {planEntitlementOptions.map((option) => (
              <label key={option.id} className="inline-flex items-center gap-1.5 whitespace-nowrap">
                <input
                  type="checkbox"
                  checked={plan.entitlements.includes(option.id)}
                  onChange={(event) => setPlan((current) => ({
                    ...current,
                    entitlements: event.target.checked
                      ? [...current.entitlements, option.id]
                      : current.entitlements.filter((item) => item !== option.id),
                  }))}
                  className="accent-purple-700"
                />
                {option.label}
              </label>
            ))}
          </fieldset>

          <button
            type="submit"
            className="flex h-9 items-center justify-center gap-2 rounded-lg bg-gradient-to-r from-fuchsia-700 to-purple-800 px-3 text-xs font-bold text-white shadow-md transition hover:-translate-y-0.5"
          >
            <PlusCircle size={15} />
            {editingPlanId ? "Save plan" : "Add plan"}
          </button>
          {editingPlanId && <button type="button" onClick={() => { setEditingPlanId(null); setPlan({ name: "", description: "", priceMonthly: "0", features: "", entitlements: [] }); }} className="h-9 rounded-lg border border-purple-200 px-3 text-xs font-bold text-purple-800 hover:bg-purple-50">Cancel edit</button>}
        </form>
      </section>

      <section className="rounded-2xl border border-purple-100 bg-white/90 p-4 shadow-[0_5px_15px_rgba(126,50,150,0.08)]">
        <div className="mb-3 flex items-center gap-2.5">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-fuchsia-100 text-purple-700"><CreditCard size={19} /></div>
          <h2 className="text-lg font-extrabold text-[#351044]">Shop subscriptions</h2>
        </div>
        {subscriptions.data?.items?.length ? (
          <DataTable
            columns={["Shop", "Plan", "Monthly price", "Status", "Period ends", "Payments"]}
            rows={subscriptions.data.items.map((item: {
              shopId?: { name?: string };
              planName: string;
              amountMonthly: number;
              currency: string;
              status: string;
              currentPeriodEnd?: string;
              charges?: Array<{ paymentId: string }>;
            }) => [
              <span className="font-semibold text-purple-950">{item.shopId?.name ?? "Shop"}</span>,
              item.planName,
              `${item.currency} ${item.amountMonthly.toLocaleString("en-IN")}`,
              <span className="capitalize">{item.status.replaceAll("_", " ")}</span>,
              item.currentPeriodEnd ? new Date(item.currentPeriodEnd).toLocaleDateString("en-IN") : "—",
              String(item.charges?.length ?? 0),
            ])}
          />
        ) : subscriptions.isLoading ? <Skeleton className="h-20" /> : <EmptyState title="No subscriptions yet" body="Shop subscriptions will appear here after a shop selects a plan." />}
      </section>

      {/* Shop owners */}
      <section className="rounded-2xl border border-purple-100 bg-white/90 p-4 shadow-[0_5px_15px_rgba(126,50,150,0.08)]">
        <div className="mb-3 flex items-center gap-2.5">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-fuchsia-100 text-purple-700">
            <Users size={19} strokeWidth={2.7} />
          </div>

          <h2 className="text-lg font-extrabold text-[#351044]">
            Shop owners
          </h2>
        </div>

        {owners.data?.items?.length ? (
          <DataTable
            columns={["Name", "Email", "Mobile", "Shop"]}
            rows={owners.data.items.map(
              (item: {
                name: string;
                email: string;
                mobile: string;
                shopId?: { name?: string };
              }) => [
                <span className="font-semibold text-purple-950">
                  {item.name}
                </span>,
                item.email,
                item.mobile,
                item.shopId?.name ?? "",
              ]
            )}
          />
        ) : owners.isLoading ? (
          <div className="py-4">
            <Skeleton className="h-20" />
          </div>
        ) : (
          <EmptyState
            title="No shop owners"
            body="Owners are created together with shops."
          />
        )}
      </section>
    </div>
  );
}
