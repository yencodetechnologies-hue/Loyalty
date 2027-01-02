import { useMemo, useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Mail, MapPin, Pencil, Phone, QrCode, Save, Search, Settings as SettingsIcon, Store, Trash2, Users } from "lucide-react";
import { api, apiError } from "../../services/api";
import { Input, Skeleton } from "../../components/ui";
import { ShopPageHero } from "../../components/ShopPageHero";
import { DataPagination } from "../../components/DataPagination";
import { DataTable } from "../../components/DataTable";
import settingsHero from "../../assets/adminsettings.png";
import "./AdminSettings.css";

type Owner = { _id: string; name: string; email: string; mobile: string; shopId?: { _id?: string; name?: string; status?: string } };
type OwnersPage = { items: Owner[]; total: number; pages: number };

export function AdminSettings() {
  const client = useQueryClient();
  const query = useQuery({ queryKey: ["admin-settings"], queryFn: async () => (await api.get("/admin/settings")).data.data });
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(50);
  const owners = useQuery<OwnersPage>({
    queryKey: ["admin-owners", { page, limit: pageSize }],
    queryFn: async () => (await api.get("/admin/owners", { params: { page, limit: pageSize } })).data.data,
  });
  const [form, setForm] = useState<Record<string, string | number | boolean> | null>(null);
  const ownerItems = useMemo(() => (owners.data?.items ?? []).filter((owner) => !search.trim() || [owner.name, owner.email, owner.mobile, owner.shopId?.name].some((value) => value?.toLowerCase().includes(search.trim().toLowerCase()))), [owners.data?.items, search]);
  if (query.isLoading) return <Skeleton className="h-40" />;
  const settings = form ?? query.data?.settings ?? {};

  function update(key: string, value: string | number | boolean) {
    setForm((current) => ({ ...(current ?? query.data?.settings ?? {}), [key]: value }));
  }

  async function save(event: FormEvent) {
    event.preventDefault();
    try {
      await api.put("/admin/settings", { brandName: settings.brandName, supportEmail: settings.supportEmail, supportPhone: settings.supportPhone, qrTtlSeconds: Number(settings.qrTtlSeconds), maintenanceMode: Boolean(settings.maintenanceMode), defaultCountry: settings.defaultCountry });
      toast.success("Settings saved");
      client.invalidateQueries({ queryKey: ["admin-settings"] });
    } catch (error) { toast.error(apiError(error)); }
  }

  async function deactivateOwner(owner: Owner) {
    if (!owner.shopId?._id || !window.confirm(`Deactivate ${owner.name}'s shop?`)) return;
    try {
      await api.delete(`/admin/shops/${owner.shopId._id}`);
      toast.success("Shop owner access deactivated");
      await Promise.all([client.invalidateQueries({ queryKey: ["admin-owners"] }), client.invalidateQueries({ queryKey: ["admin-shops"] })]);
    } catch (error) { toast.error(apiError(error)); }
  }

  return <div className="admin-settings-page">
    <ShopPageHero title="Settings" description="Platform identity, QR lifetime, and shop owner access." image={settingsHero} imageAlt="Platform settings illustration" />

    <section className="admin-settings-panel">
      <header className="admin-settings-heading"><span><SettingsIcon size={17} /></span><div><h2>Platform Identity</h2><p>Manage your platform's basic settings and preferences.</p></div></header>
      <form onSubmit={save} className="admin-platform-form">
        <label><b>Brand Name<em>*</em></b><span><Store size={13} /><Input value={String(settings.brandName ?? "")} onChange={(event) => update("brandName", event.target.value)} required /></span></label>
        <label><b>Support Email<em>*</em></b><span><Mail size={13} /><Input type="email" value={String(settings.supportEmail ?? "")} onChange={(event) => update("supportEmail", event.target.value)} required /></span></label>
        <label><b>Support Phone</b><span><Phone size={13} /><Input value={String(settings.supportPhone ?? "")} onChange={(event) => update("supportPhone", event.target.value)} /></span></label>
        <label><b>QR Lifetime (Seconds)<em>*</em></b><span><QrCode size={13} /><Input type="number" min="5" value={String(settings.qrTtlSeconds ?? 60)} onChange={(event) => update("qrTtlSeconds", event.target.value)} required /></span></label>
        <label><b>Default Country</b><span><MapPin size={13} /><select value={String(settings.defaultCountry ?? "India")} onChange={(event) => update("defaultCountry", event.target.value)}><option>India</option><option>United States</option><option>United Kingdom</option><option>Canada</option><option>Australia</option></select></span></label>
        <label className={`admin-maintenance-toggle ${settings.maintenanceMode ? "is-on" : ""}`}><input type="checkbox" checked={Boolean(settings.maintenanceMode)} onChange={(event) => update("maintenanceMode", event.target.checked)} /><i /><span><b>Maintenance Mode</b><small>Temporarily disable platform access for all users.</small></span></label>
        <button className="admin-settings-save" type="submit"><Save size={13} />Save Settings</button>
      </form>
    </section>

    <section className="admin-settings-panel admin-owners-panel">
      <header className="admin-settings-heading"><span><Users size={17} /></span><div><h2>Shop Owners</h2><p>Manage and view all registered shop owners.</p></div><label className="admin-owner-search"><Search size={13} /><input type="search" placeholder="Search owners..." value={search} onChange={(event) => { setSearch(event.target.value); setPage(1); }} /></label></header>
      {owners.isLoading ? <div className="admin-owners-empty">Loading shop owners...</div> : owners.isError ? <div className="admin-owners-empty is-error">Couldn't load shop owners.</div> : ownerItems.length ? <DataTable compact bare wrapperClassName="admin-owners-table-wrap" tableClassName="admin-owners-table" columns={["#", "Name", "Email", "Mobile", "Shop", "Actions"]} rows={ownerItems.map((owner, index) => [String((page - 1) * pageSize + index + 1), <span className="admin-owner-name"><i>{owner.name.slice(0, 1).toUpperCase()}</i><b>{owner.name}</b></span>, <span className="admin-owner-cell"><Mail size={12} />{owner.email}</span>, <span className="admin-owner-cell"><Phone size={12} />{owner.mobile}</span>, <span className="admin-owner-cell"><Store size={12} />{owner.shopId?.name || "—"}</span>, <span className="admin-owner-actions">{owner.shopId?._id && <Link to={`/admin/shops/${owner.shopId._id}`} aria-label={`Edit ${owner.shopId.name ?? "shop"}`} title="Edit shop"><Pencil size={13} /></Link>}<button type="button" aria-label={`Deactivate ${owner.name}`} title="Deactivate shop owner" onClick={() => void deactivateOwner(owner)}><Trash2 size={13} /></button></span>])} /> : <div className="admin-owners-empty">No shop owners found.</div>}
      <DataPagination page={page} pageCount={owners.data?.pages ?? 1} pageSize={pageSize} itemLabel="Shop owners" onPageChange={setPage} onPageSizeChange={(size) => { setPageSize(size); setPage(1); }} />
    </section>
  </div>;
}
