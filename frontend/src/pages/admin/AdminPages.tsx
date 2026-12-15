import { useState, type FormEvent } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Gift, Store, Users, Receipt, Ticket, Clock } from "lucide-react";
import { toast } from "sonner";
import { api, apiError, downloadExport } from "../../services/api";
import { Badge, Button, Card, EmptyState, ErrorState, Field, Input, PageHeader, Select, Skeleton, StatCard, StatusBadge, Textarea, Toolbar, fieldLabel } from "../../components/ui";
import { DataTable } from "../../components/DataTable";

function useList(key: string, url: string, params?: Record<string, string>) {
  return useQuery({
    queryKey: [key, params],
    queryFn: async () => (await api.get(url, { params })).data.data,
  });
}

export function AdminDashboard() {
  const query = useQuery({ queryKey: ["admin-dashboard"], queryFn: async () => (await api.get("/admin/dashboard")).data.data });
  if (query.isLoading) return <Skeleton className="h-64" />;
  if (query.isError) return <ErrorState message={apiError(query.error)} />;
  const data = query.data;
  const chart = [
    { name: "Shops", value: data.shops },
    { name: "Customers", value: data.customers },
    { name: "Transactions", value: data.transactions },
    { name: "Redeemed", value: data.rewardsRedeemed },
    { name: "Offers", value: data.activeOffers },
  ];
  return (
    <div>
      <PageHeader title="Platform overview" subtitle="Shops, customers, and loyalty activity across the network." />
      <div className="grid gap-4 md:grid-cols-3 xl:grid-cols-6">
        <StatCard label="Shops" value={data.shops} icon={<Store size={18} />} />
        <StatCard label="Customers" value={data.customers} icon={<Users size={18} />} accent="sky" />
        <StatCard label="Transactions" value={data.transactions} icon={<Receipt size={18} />} />
        <StatCard label="Rewards redeemed" value={data.rewardsRedeemed} icon={<Gift size={18} />} accent="amber" />
        <StatCard label="Active offers" value={data.activeOffers} icon={<Ticket size={18} />} />
        <StatCard label="Pending shops" value={data.pendingShops} icon={<Clock size={18} />} accent="rose" />
      </div>
      <Card className="mt-6 overflow-hidden">
        <div className="mb-4">
          <h2 className="font-semibold text-slate-900">Network activity</h2>
          <p className="text-sm text-slate-500">Current totals across shops, customers, and rewards.</p>
        </div>
        <div className="h-72">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chart}>
              <CartesianGrid strokeDasharray="3 3" stroke="#dce7e4" vertical={false} />
              <XAxis dataKey="name" tick={{ fill: "#5b6d6a", fontSize: 12 }} axisLine={false} tickLine={false} />
              <YAxis allowDecimals={false} tick={{ fill: "#5b6d6a", fontSize: 12 }} axisLine={false} tickLine={false} />
              <Tooltip cursor={{ fill: "rgba(15, 118, 110, 0.06)" }} contentStyle={{ borderRadius: 12, borderColor: "#dce7e4" }} />
              <Bar dataKey="value" fill="#0f766e" radius={[8, 8, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </Card>
    </div>
  );
}

export function AdminShops() {
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const query = useList("admin-shops", "/admin/shops", { search, status, limit: "50" });
  const client = useQueryClient();
  async function act(id: string, action: "approve" | "reject" | "delete") {
    try {
      if (action === "delete") await api.delete(`/admin/shops/${id}`);
      else await api.post(`/admin/shops/${id}/${action}`, action === "reject" ? { reason: "Rejected by administrator" } : {});
      toast.success("Shop updated");
      client.invalidateQueries({ queryKey: ["admin-shops"] });
    } catch (error) {
      toast.error(apiError(error));
    }
  }
  return (
    <div>
      <PageHeader title="Shops" subtitle="Approve, edit, and deactivate shops." action={<Link to="/admin/shops/add"><Button>Add shop</Button></Link>} />
      <Toolbar>
        <Input placeholder="Search shops" value={search} onChange={(e) => setSearch(e.target.value)} className="max-w-xs" />
        <Select value={status} onChange={(e) => setStatus(e.target.value)} className="max-w-xs">
          <option value="">All statuses</option>
          <option value="active">Active</option>
          <option value="pending">Pending</option>
          <option value="inactive">Inactive</option>
          <option value="rejected">Rejected</option>
        </Select>
      </Toolbar>
      {query.isLoading ? <Skeleton className="h-40" /> : null}
      {query.data?.items?.length === 0 ? <EmptyState title="No shops yet" body="Create the first shop to start issuing loyalty cards." /> : null}
      {query.data?.items?.length ? (
        <DataTable
          columns={["Shop", "Owner", "City", "Status", "Actions"]}
          rows={query.data.items.map((shop: { _id: string; name: string; ownerName: string; city: string; status: string }) => [
            <Link className="font-semibold text-teal-800 hover:underline" to={`/admin/shops/${shop._id}`}>{shop.name}</Link>,
            shop.ownerName,
            shop.city,
            <StatusBadge status={shop.status} />,
            <div className="flex flex-wrap gap-2">
              <Button variant="secondary" className="px-3 py-1.5" onClick={() => act(shop._id, "approve")}>Approve</Button>
              <Button variant="secondary" className="px-3 py-1.5" onClick={() => act(shop._id, "reject")}>Reject</Button>
              <Button variant="danger" className="px-3 py-1.5" onClick={() => act(shop._id, "delete")}>Deactivate</Button>
            </div>,
          ])}
        />
      ) : null}
    </div>
  );
}

const emptyShop = {
  name: "",
  ownerName: "",
  mobile: "",
  email: "",
  password: "",
  category: "Juice",
  address: "",
  city: "",
  state: "",
  country: "India",
  description: "",
  status: "active",
};

export function AdminShopForm() {
  const navigate = useNavigate();
  const [form, setForm] = useState(emptyShop);
  const [saving, setSaving] = useState(false);
  function set(key: string, value: string) {
    setForm((current) => ({ ...current, [key]: value }));
  }
  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setSaving(true);
    try {
      const payload = { ...form, password: form.password || undefined };
      const res = await api.post("/admin/shops", payload);
      if (res.data.data.inviteToken) toast.success(`Invitation token: ${res.data.data.inviteToken}`);
      else toast.success("Shop created");
      navigate(`/admin/shops/${res.data.data.shop._id}`);
    } catch (error) {
      toast.error(apiError(error));
    } finally {
      setSaving(false);
    }
  }
  return (
    <div>
      <PageHeader title="Add shop" subtitle="Create a shop and its owner account. Leave the password blank to issue an invitation." />
      <Card>
        <h2 className="mb-4 font-semibold text-slate-900">Shop and owner details</h2>
        <form className="grid gap-4 md:grid-cols-2" onSubmit={onSubmit}>
          <Field label="Shop name"><Input value={form.name} onChange={(e) => set("name", e.target.value)} required /></Field>
          <Field label="Owner name"><Input value={form.ownerName} onChange={(e) => set("ownerName", e.target.value)} required /></Field>
          <Field label="Mobile"><Input value={form.mobile} onChange={(e) => set("mobile", e.target.value)} required /></Field>
          <Field label="Email"><Input type="email" value={form.email} onChange={(e) => set("email", e.target.value)} required /></Field>
          <Field label="Password"><Input type="password" value={form.password} onChange={(e) => set("password", e.target.value)} /></Field>
          <Field label="Category"><Input value={form.category} onChange={(e) => set("category", e.target.value)} required /></Field>
          <Field label="Address"><Input value={form.address} onChange={(e) => set("address", e.target.value)} required /></Field>
          <Field label="City"><Input value={form.city} onChange={(e) => set("city", e.target.value)} required /></Field>
          <Field label="State"><Input value={form.state} onChange={(e) => set("state", e.target.value)} required /></Field>
          <Field label="Country"><Input value={form.country} onChange={(e) => set("country", e.target.value)} required /></Field>
          <Field label="Status">
            <Select value={form.status} onChange={(e) => set("status", e.target.value)}>
              <option value="active">Active</option>
              <option value="pending">Pending</option>
              <option value="inactive">Inactive</option>
            </Select>
          </Field>
          <div className="md:col-span-2"><Field label="Description"><Textarea value={form.description} onChange={(e) => set("description", e.target.value)} /></Field></div>
          <div><Button disabled={saving}>{saving ? "Saving..." : "Create shop"}</Button></div>
        </form>
      </Card>
    </div>
  );
}

export function AdminShopDetail() {
  const { id } = useParams();
  const query = useQuery({ queryKey: ["admin-shop", id], queryFn: async () => (await api.get(`/admin/shops/${id}`)).data.data });
  const client = useQueryClient();
  const [form, setForm] = useState<Record<string, string> | null>(null);
  if (query.isLoading) return <Skeleton className="h-48" />;
  if (query.isError) return <ErrorState message={apiError(query.error)} />;
  const shop = query.data.shop;
  const values = form ?? {
    name: shop.name,
    ownerName: shop.ownerName,
    mobile: shop.mobile,
    email: shop.email,
    category: shop.category,
    address: shop.address,
    city: shop.city,
    state: shop.state,
    country: shop.country,
    description: shop.description ?? "",
    status: shop.status,
  };
  async function save(event: FormEvent) {
    event.preventDefault();
    try {
      await api.put(`/admin/shops/${id}`, values);
      toast.success("Shop saved");
      client.invalidateQueries({ queryKey: ["admin-shop", id] });
    } catch (error) {
      toast.error(apiError(error));
    }
  }
  return (
    <div>
      <PageHeader title={shop.name} subtitle={`${query.data.stats.customers} customers · ${query.data.stats.offers} offers · ${query.data.stats.transactions} transactions`} />
      <div className="mb-4 grid gap-4 md:grid-cols-3">
        <StatCard label="Customers" value={query.data.stats.customers} icon={<Users size={18} />} />
        <StatCard label="Offers" value={query.data.stats.offers} icon={<Ticket size={18} />} accent="amber" />
        <StatCard label="Transactions" value={query.data.stats.transactions} icon={<Receipt size={18} />} accent="sky" />
      </div>
      <Card>
        <div className="mb-4 flex items-center justify-between gap-3">
          <h2 className="font-semibold text-slate-900">Shop details</h2>
          <StatusBadge status={shop.status} />
        </div>
        <form className="grid gap-4 md:grid-cols-2" onSubmit={save}>
          {Object.entries(values).map(([key, value]) => (
            <Field key={key} label={fieldLabel(key)}>
              {key === "status" ? (
                <Select value={value} onChange={(e) => setForm({ ...values, [key]: e.target.value })}>
                  <option value="active">Active</option>
                  <option value="pending">Pending</option>
                  <option value="inactive">Inactive</option>
                  <option value="rejected">Rejected</option>
                </Select>
              ) : key === "description" ? (
                <Textarea value={value} onChange={(e) => setForm({ ...values, [key]: e.target.value })} />
              ) : (
                <Input value={value} onChange={(e) => setForm({ ...values, [key]: e.target.value })} />
              )}
            </Field>
          ))}
          <div><Button>Save changes</Button></div>
        </form>
      </Card>
    </div>
  );
}

export function AdminCustomers() {
  const [search, setSearch] = useState("");
  const query = useList("admin-customers", "/admin/customers", { search, limit: "50" });
  const client = useQueryClient();
  async function setStatus(id: string, status: string) {
    try {
      await api.put(`/admin/customers/${id}`, { status });
      toast.success("Customer updated");
      client.invalidateQueries({ queryKey: ["admin-customers"] });
    } catch (error) {
      toast.error(apiError(error));
    }
  }
  return (
    <div>
      <PageHeader title="Customers" subtitle="Manage customer accounts and deletion requests." />
      <Toolbar>
        <Input className="max-w-xs" placeholder="Search customers" value={search} onChange={(e) => setSearch(e.target.value)} />
      </Toolbar>
      {query.isLoading ? <Skeleton className="h-40" /> : null}
      {query.data?.items?.length === 0 ? <EmptyState title="No customers" body="Customers appear here after they register in the mobile app." /> : null}
      {query.data?.items?.length ? (
        <DataTable
          columns={["Name", "Mobile", "Status", "Actions"]}
          rows={query.data.items.map((item: { _id: string; name: string; mobile: string; status: string }) => [
            <span className="font-semibold text-slate-800">{item.name}</span>,
            item.mobile,
            <StatusBadge status={item.status} />,
            <div className="flex gap-2">
              <Button variant="secondary" className="px-3 py-1.5" onClick={() => setStatus(item._id, "active")}>Activate</Button>
              <Button variant="danger" className="px-3 py-1.5" onClick={() => setStatus(item._id, "inactive")}>Deactivate</Button>
            </div>,
          ])}
        />
      ) : null}
    </div>
  );
}

export function AdminTransactions() {
  const query = useList("admin-transactions", "/admin/transactions", { limit: "50" });
  const qr = useList("admin-qr", "/admin/qr-activity", { limit: "20" });
  return (
    <div className="space-y-6">
      <PageHeader title="Transactions" subtitle="Loyalty stamps, adjustments, and redemptions." />
      {query.data?.items?.length ? (
        <DataTable
          columns={["Type", "Shop", "Customer", "Offer", "Stamps", "When"]}
          rows={query.data.items.map((item: { type: string; shopId?: { name?: string }; customerId?: { name?: string; mobile?: string }; offerId?: { title?: string }; stampsEarned: number; createdAt: string }) => [
            <Badge>{item.type}</Badge>,
            item.shopId?.name ?? "",
            `${item.customerId?.name ?? ""} ${item.customerId?.mobile ?? ""}`,
            item.offerId?.title ?? "",
            item.stampsEarned,
            new Date(item.createdAt).toLocaleString(),
          ])}
        />
      ) : <EmptyState title="No transactions" body="Stamp and redemption activity will appear here." />}
      <PageHeader title="QR scanning activity" />
      {qr.data?.items?.length ? (
        <DataTable
          columns={["Customer", "Shop", "Used", "Created"]}
          rows={qr.data.items.map((item: { customerId?: { name?: string }; verifiedByShopId?: { name?: string }; consumed: boolean; createdAt: string }) => [
            item.customerId?.name ?? "",
            item.verifiedByShopId?.name ?? "—",
            <Badge tone={item.consumed ? "green" : "amber"}>{item.consumed ? "Yes" : "No"}</Badge>,
            new Date(item.createdAt).toLocaleString(),
          ])}
        />
      ) : <EmptyState title="No QR activity" body="Generated customer QR codes appear here." />}
    </div>
  );
}

export function AdminRewards() {
  const rewards = useList("admin-rewards", "/admin/rewards", { limit: "50" });
  const redemptions = useList("admin-redemptions", "/admin/redemptions", { limit: "50" });
  return (
    <div className="space-y-6">
      <PageHeader title="Rewards" subtitle="Unlocked rewards and redemption history." />
      {rewards.data?.items?.length ? (
        <DataTable
          columns={["Reward", "Shop", "Customer", "Status"]}
          rows={rewards.data.items.map((item: { title: string; status: string; shopId?: { name?: string }; customerId?: { name?: string } }) => [
            <span className="font-semibold text-slate-800">{item.title}</span>,
            item.shopId?.name ?? "",
            item.customerId?.name ?? "",
            <StatusBadge status={item.status} />,
          ])}
        />
      ) : <EmptyState title="No rewards" body="Rewards unlock when a customer reaches an offer threshold." />}
      <PageHeader title="Redemption history" />
      {redemptions.data?.items?.length ? (
        <DataTable
          columns={["Shop", "Customer", "Offer", "Redeemed"]}
          rows={redemptions.data.items.map((item: { shopId?: { name?: string }; customerId?: { name?: string }; offerId?: { title?: string }; redeemedAt: string }) => [
            item.shopId?.name ?? "",
            item.customerId?.name ?? "",
            item.offerId?.title ?? "",
            new Date(item.redeemedAt).toLocaleString(),
          ])}
        />
      ) : <EmptyState title="No redemptions" body="Redeemed rewards are recorded here." />}
    </div>
  );
}

export function AdminReports() {
  const [type, setType] = useState("transactions");
  const query = useQuery({ queryKey: ["admin-reports", type], queryFn: async () => (await api.get("/admin/reports", { params: { type } })).data.data });
  const rows: Record<string, unknown>[] = query.data?.rows ?? [];
  const columns = rows[0] ? Object.keys(rows[0]) : [];
  return (
    <div>
      <PageHeader
        title="Reports"
        subtitle="Export platform activity to CSV or Excel."
        action={
          <div className="flex gap-2">
            <Button variant="secondary" onClick={() => downloadExport(`/admin/reports/export?type=${type}&format=csv`, `${type}.csv`)}>CSV</Button>
            <Button onClick={() => downloadExport(`/admin/reports/export?type=${type}&format=xlsx`, `${type}.xlsx`)}>Excel</Button>
          </div>
        }
      />
      <Toolbar>
        <Select className="max-w-xs" value={type} onChange={(e) => setType(e.target.value)}>
          <option value="transactions">Transactions</option>
          <option value="shops">Shops</option>
          <option value="customers">Customers</option>
          <option value="redemptions">Redemptions</option>
        </Select>
      </Toolbar>
      {rows.length ? <DataTable columns={columns} rows={rows.map((row) => columns.map((column) => String(row[column] ?? "")))} /> : <EmptyState title="No report rows" body="Activity will appear after shops start recording loyalty transactions." />}
    </div>
  );
}

export function AdminSettings() {
  const client = useQueryClient();
  const query = useQuery({ queryKey: ["admin-settings"], queryFn: async () => (await api.get("/admin/settings")).data.data });
  const owners = useList("admin-owners", "/admin/owners", { limit: "20" });
  const [form, setForm] = useState<Record<string, string | number | boolean> | null>(null);
  const [plan, setPlan] = useState({ name: "", description: "", priceMonthly: "0" });
  if (query.isLoading) return <Skeleton className="h-40" />;
  const settings = form ?? query.data.settings ?? {};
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
      client.invalidateQueries({ queryKey: ["admin-settings"] });
    } catch (error) {
      toast.error(apiError(error));
    }
  }
  async function addPlan(event: FormEvent) {
    event.preventDefault();
    try {
      await api.post("/admin/plans", { ...plan, priceMonthly: Number(plan.priceMonthly), features: [] });
      toast.success("Plan saved");
      client.invalidateQueries({ queryKey: ["admin-settings"] });
    } catch (error) {
      toast.error(apiError(error));
    }
  }
  return (
    <div className="space-y-6">
      <PageHeader title="Settings" subtitle="Platform identity, QR lifetime, and future subscription plans." />
      <Card>
        <h2 className="mb-4 font-semibold text-slate-900">Platform identity</h2>
        <form className="grid gap-4 md:grid-cols-2" onSubmit={save}>
          <Field label="Brand name"><Input value={String(settings.brandName ?? "")} onChange={(e) => setForm({ ...settings, brandName: e.target.value })} /></Field>
          <Field label="Support email"><Input value={String(settings.supportEmail ?? "")} onChange={(e) => setForm({ ...settings, supportEmail: e.target.value })} /></Field>
          <Field label="Support phone"><Input value={String(settings.supportPhone ?? "")} onChange={(e) => setForm({ ...settings, supportPhone: e.target.value })} /></Field>
          <Field label="QR lifetime (seconds)"><Input type="number" value={String(settings.qrTtlSeconds ?? 60)} onChange={(e) => setForm({ ...settings, qrTtlSeconds: e.target.value })} /></Field>
          <Field label="Default country"><Input value={String(settings.defaultCountry ?? "")} onChange={(e) => setForm({ ...settings, defaultCountry: e.target.value })} /></Field>
          <label className="panel-3d flex items-center gap-2 rounded-xl px-3 py-2 text-sm font-medium text-slate-700"><input type="checkbox" checked={Boolean(settings.maintenanceMode)} onChange={(e) => setForm({ ...settings, maintenanceMode: e.target.checked })} /> Maintenance mode</label>
          <div><Button>Save settings</Button></div>
        </form>
      </Card>
      <Card>
        <h2 className="font-semibold text-slate-900">Subscription plans</h2>
        <div className="mt-3 grid gap-3 md:grid-cols-3">
          {(query.data.plans ?? []).map((item: { _id: string; name: string; priceMonthly: number; description: string }) => (
            <div key={item._id} className="panel-3d rounded-2xl bg-gradient-to-b from-white to-teal-50 p-4">
              <p className="font-semibold">{item.name}</p>
              <p className="mt-1 text-sm text-slate-500">{item.description}</p>
              <p className="mt-3 text-lg font-bold text-teal-800">₹{item.priceMonthly}<span className="text-sm font-medium text-slate-500">/month</span></p>
            </div>
          ))}
        </div>
        <form className="mt-4 grid gap-3 md:grid-cols-4" onSubmit={addPlan}>
          <Input placeholder="Plan name" value={plan.name} onChange={(e) => setPlan({ ...plan, name: e.target.value })} required />
          <Input placeholder="Description" value={plan.description} onChange={(e) => setPlan({ ...plan, description: e.target.value })} />
          <Input placeholder="Monthly price" value={plan.priceMonthly} onChange={(e) => setPlan({ ...plan, priceMonthly: e.target.value })} />
          <Button>Add plan</Button>
        </form>
      </Card>
      <div>
        <PageHeader title="Shop owners" />
        {owners.data?.items?.length ? (
          <DataTable
            columns={["Name", "Email", "Mobile", "Shop"]}
            rows={owners.data.items.map((item: { name: string; email: string; mobile: string; shopId?: { name?: string } }) => [
              <span className="font-semibold text-slate-800">{item.name}</span>,
              item.email,
              item.mobile,
              item.shopId?.name ?? "",
            ])}
          />
        ) : <EmptyState title="No shop owners" body="Owners are created together with shops." />}
      </div>
    </div>
  );
}
