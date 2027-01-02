import { useState } from "react";
import { Link } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Building2, CalendarDays, Check, CircleSlash, Download, Eye, MapPin, Plus, Store, Users } from "lucide-react";
import { ShopManagementPage, type ShopPageRow } from "../../components/ShopManagementPage";
import type { ShopPageStat } from "../../components/ShopPageStats";
import { api, apiError } from "../../services/api";
import shopsHero from "../../assets/shopadmin-hero.png";
import "./AdminShops.css";

type AdminShop = {
  _id: string;
  name: string;
  ownerName?: string;
  city?: string;
  category?: string;
  status: string;
  createdAt?: string;
};
type ShopPageData = { items: AdminShop[]; total: number; pages: number };
type StatusFilter = "" | "active" | "inactive" | "pending" | "rejected";

export function AdminShops() {
  const [search, setSearch] = useState("");
  const [city, setCity] = useState("");
  const [status, setStatus] = useState<StatusFilter>("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(50);
  const client = useQueryClient();

  const query = useQuery<ShopPageData>({
    queryKey: ["admin-shops", { search, city, status, page, limit: pageSize }],
    queryFn: async () => (await api.get("/admin/shops", { params: { search, city, status, page, limit: pageSize } })).data.data,
  });
  const summaryQuery = useQuery({
    queryKey: ["admin-shops-summary"],
    queryFn: async () => {
      const [all, active, inactive, pending] = await Promise.all([
        api.get("/admin/shops", { params: { limit: 1 } }),
        api.get("/admin/shops", { params: { status: "active", limit: 1 } }),
        api.get("/admin/shops", { params: { status: "inactive", limit: 1 } }),
        api.get("/admin/shops", { params: { status: "pending", limit: 1 } }),
      ]);
      return {
        total: all.data.data.total,
        active: active.data.data.total,
        inactive: inactive.data.data.total,
        pending: pending.data.data.total,
        cities: [...new Set((all.data.data.items as AdminShop[]).map((shop) => shop.city).filter((value): value is string => Boolean(value)))].sort(),
      };
    },
  });

  const shops = query.data?.items ?? [];
  const cities = summaryQuery.data?.cities ?? [];
  const visibleShops = shops;
  const stats: ShopPageStat[] = [
    { label: "Total Shops", value: summaryQuery.isLoading ? "—" : summaryQuery.data?.total ?? 0, icon: Store, tone: "purple" },
    { label: "Active Shops", value: summaryQuery.isLoading ? "—" : summaryQuery.data?.active ?? 0, icon: Check, tone: "green" },
    { label: "Inactive Shops", value: summaryQuery.isLoading ? "—" : summaryQuery.data?.inactive ?? 0, icon: CircleSlash, tone: "orange" },
    { label: "Pending Shops", value: summaryQuery.isLoading ? "—" : summaryQuery.data?.pending ?? 0, icon: Users, tone: "pink" },
  ];

  async function setShopActive(id: string, active: boolean) {
    try {
      if (active) await api.post(`/admin/shops/${id}/approve`);
      else await api.delete(`/admin/shops/${id}`);
      toast.success(active ? "Shop activated" : "Shop deactivated");
      await Promise.all([
        client.invalidateQueries({ queryKey: ["admin-shops"] }),
        client.invalidateQueries({ queryKey: ["admin-shops-summary"] }),
      ]);
    } catch (error) {
      toast.error(apiError(error));
    }
  }

  function exportShops() {
    const columns = ["Shop", "Owner", "City", "Category", "Status", "Joined"];
    const escape = (value: unknown) => `"${String(value ?? "").replaceAll('"', '""')}"`;
    const lines = [columns, ...visibleShops.map((shop) => [shop.name, shop.ownerName, shop.city, shop.category, shop.status, shop.createdAt ? new Date(shop.createdAt).toLocaleDateString("en-IN") : ""])];
    const file = new Blob([lines.map((row) => row.map(escape).join(",")).join("\n")], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(file);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = "shops.csv";
    anchor.click();
    URL.revokeObjectURL(url);
  }

  const rows: ShopPageRow[] = visibleShops.map((shop) => {
    const active = shop.status.toLowerCase() === "active";
    const date = shop.createdAt ? new Date(shop.createdAt).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" }) : "—";
    return {
      key: shop._id,
      cells: [
        <Link to={`/admin/shops/${shop._id}`} className="admin-shop-name"><span className="admin-shop-avatar"><Store size={17} /></span><span><b>{shop.name}</b><small>{shop.category || "Shop"}</small></span></Link>,
        <span className="admin-shop-owner"><i>{(shop.ownerName || "O").slice(0, 1).toUpperCase()}</i>{shop.ownerName || "—"}</span>,
        <span className="admin-shop-city"><MapPin size={14} />{shop.city || "—"}</span>,
        <span className={`admin-shop-status ${active ? "is-active" : shop.status.toLowerCase() === "pending" ? "is-pending" : "is-inactive"}`}><i />{shop.status.charAt(0).toUpperCase() + shop.status.slice(1)}</span>,
        <span className="admin-shop-date"><CalendarDays size={13} />{date}</span>,
        <span className="admin-shop-actions"><Link to={`/admin/shops/${shop._id}`} aria-label={`View ${shop.name}`} title="View shop"><Eye size={14} /></Link><button type="button" onClick={() => setShopActive(shop._id, !active)} aria-label={`${active ? "Deactivate" : "Activate"} ${shop.name}`} title={`${active ? "Deactivate" : "Activate"} shop`}><CircleSlash size={14} /></button></span>,
      ],
    };
  });

  return <div className="admin-shops-page"><ShopManagementPage
    title="Shops"
    description="Manage, edit, and deactivate shops."
    heroImage={shopsHero}
    heroAlt="Shop storefront illustration"
    stats={stats}
    search={search}
    searchPlaceholder="Search shops..."
    onSearchChange={(value) => { setSearch(value); setPage(1); }}
    filters={<><label><Building2 size={14} /><select aria-label="Filter shops by city" value={city} onChange={(event) => { setCity(event.target.value); setPage(1); }}><option value="">All Cities</option>{cities.map((item) => <option key={item}>{item}</option>)}</select></label><label><select aria-label="Filter shops by status" value={status} onChange={(event) => { setStatus(event.target.value as StatusFilter); setPage(1); }}><option value="">All Statuses</option><option value="active">Active</option><option value="inactive">Inactive</option><option value="pending">Pending</option><option value="rejected">Rejected</option></select></label></>}
    actions={<><button type="button" className="admin-shops-export" onClick={exportShops}><Download size={14} />Export</button><Link to="/admin/shops/add" className="admin-shops-add"><Plus size={16} />Add Shop</Link></>}
    columns={[{ label: "Shop", icon: Store }, { label: "Owner", icon: Users }, { label: "City", icon: MapPin }, { label: "Status", icon: Check }, { label: "Joined On", icon: CalendarDays }, { label: "Actions", align: "center" }]}
    rows={rows}
    loading={query.isLoading}
    loadingLabel="shops"
    error={query.isError}
    errorLabel={query.error ? apiError(query.error) : undefined}
    emptyTitle="No shops found"
    emptyDescription={search || status || city ? "Try changing your search or filters." : "Create the first shop to start issuing loyalty cards."}
    page={page}
    pageCount={query.data?.pages ?? 1}
    pageSize={pageSize}
    itemLabel="Shops"
    onPageChange={setPage}
    onPageSizeChange={(size) => { setPageSize(size); setPage(1); }}
  /></div>;
}
