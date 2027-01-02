import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Ban, Check, CircleCheck, Download, Phone, Store, Unlink, UsersRound, PauseCircle } from "lucide-react";
import { ShopPageHero } from "../../components/ShopPageHero";
import { ShopPageStats, type ShopPageStat } from "../../components/ShopPageStats";
import { DataPagination } from "../../components/DataPagination";
import { DataTable } from "../../components/DataTable";
import { api, apiError } from "../../services/api";
import customerHero from "../../assets/admincustomer.png";
import "./AdminCustomers.css";

type ShopInfo = { _id?: string; id?: string; name?: string };
type Customer = { _id: string; name: string; mobile: string; status: string; associatedShops?: ShopInfo[]; shops?: ShopInfo[]; shopId?: ShopInfo | string | null; shopName?: string };
type CustomerStats = { total: number; active: number; inactive: number; linked: number; unlinked: number };
type CustomersResponse = { items: Customer[]; total: number; page: number; limit: number; pages: number; stats: CustomerStats };
type Shop = { _id: string; name: string };

export function AdminCustomers() {
  const [search, setSearch] = useState("");
  const [shopFilter, setShopFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(4);
  const client = useQueryClient();

  const query = useQuery<CustomersResponse>({
    queryKey: ["admin-customers", { search, shopFilter, statusFilter, page, limit: pageSize }],
    queryFn: async () => (await api.get("/admin/customers", { params: { search, page, limit: pageSize, ...(statusFilter ? { status: statusFilter } : {}), ...(shopFilter ? { shopId: shopFilter } : {}) } })).data.data,
  });
  const shopsQuery = useQuery<Shop[]>({
    queryKey: ["admin-customer-shop-options"],
    queryFn: async () => (await api.get("/admin/shops", { params: { limit: 100 } })).data.data.items,
  });

  const customers = query.data?.items ?? [];
  const stats = query.data?.stats;
  const metricCards: ShopPageStat[] = [
    { label: "Total Customers", value: stats?.total ?? "—", icon: UsersRound, tone: "purple" },
    { label: "Active Customers", value: stats?.active ?? "—", icon: CircleCheck, tone: "green" },
    { label: "Inactive Customers", value: stats?.inactive ?? "—", icon: PauseCircle, tone: "orange" },
    { label: "Shop-Linked Customers", value: stats?.linked ?? "—", icon: Store, tone: "purple" },
    { label: "Not Linked to a Shop", value: stats?.unlinked ?? "—", icon: Unlink, tone: "pink" },
  ];

  async function setCustomerStatus(customer: Customer) {
    const nextStatus = customer.status.toLowerCase() === "active" ? "inactive" : "active";
    try {
      await api.put(`/admin/customers/${customer._id}`, { status: nextStatus });
      toast.success(nextStatus === "active" ? "Customer activated" : "Customer deactivated");
      await client.invalidateQueries({ queryKey: ["admin-customers"] });
    } catch (error) {
      toast.error(apiError(error));
    }
  }

  function exportCustomers() {
    const escape = (value: unknown) => `"${String(value ?? "").replaceAll('"', '""')}"`;
    const lines = [["Customer", "Mobile", "Associated Shops", "Status"], ...customers.map((customer) => [customer.name, customer.mobile, customer.associatedShops?.map((shop) => shop.name).join("; ") || "Not linked", customer.status])];
    const file = new Blob([lines.map((row) => row.map(escape).join(",")).join("\n")], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(file);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = "customers.csv";
    anchor.click();
    URL.revokeObjectURL(url);
  }

  return <div className="admin-customers-page">
    <ShopPageHero title="Customers" description="Manage all registered customers, view their shop association and account status." image={customerHero} imageAlt="Customer community illustration" />
    <ShopPageStats stats={metricCards} label="Customers" />

    <section className="admin-customers-toolbar">
      <label className="admin-customers-search"><span className="sr-only">Search customers by name or mobile</span><UsersRound size={15} /><input type="search" value={search} placeholder="Search by name or mobile..." onChange={(event) => { setSearch(event.target.value); setPage(1); }} /></label>
      <div className="admin-customers-filters">
        <label><Store size={14} /><select aria-label="Filter by shop" value={shopFilter} onChange={(event) => { setShopFilter(event.target.value); setPage(1); }}><option value="">All Shops</option><option value="unlinked">Not Linked</option>{(shopsQuery.data ?? []).map((shop) => <option key={shop._id} value={shop._id}>{shop.name}</option>)}</select></label>
        <label><CircleCheck size={14} /><select aria-label="Filter by status" value={statusFilter} onChange={(event) => { setStatusFilter(event.target.value); setPage(1); }}><option value="">All Statuses</option><option value="active">Active</option><option value="inactive">Inactive</option><option value="pending">Pending</option></select></label>
        <button type="button" className="admin-customers-export" onClick={exportCustomers}><Download size={14} />Export</button>
      </div>
    </section>

    <section className="admin-customers-records">
      {query.isLoading ? <div className="admin-customers-message">Loading customers...</div>
        : query.isError ? <div className="admin-customers-message is-error">{apiError(query.error)}</div>
        : customers.length ? <DataTable compact bare wrapperClassName="admin-customers-table-scroll" tableClassName="admin-customers-table" columns={[{ label: "#", className: "number-column", align: "center" }, "Customer", "Mobile", "Associated Shop(s)", "Status", { label: "Actions", className: "actions-column", align: "center" }]} rows={customers.map((customer, index) => {
            const associated = customer.associatedShops ?? customer.shops ?? [];
            const active = customer.status.toLowerCase() === "active";
            return [<span className="admin-customer-index">{(page - 1) * pageSize + index + 1}</span>, <span className="admin-customer-name"><i>{customer.name?.slice(0, 1).toUpperCase() || "C"}</i><b>{customer.name}</b></span>, <span className="admin-customer-mobile"><Phone size={14} />{customer.mobile}</span>, associated.length ? <span className="admin-customer-shop"><Store size={12} />{associated.map((shop) => shop.name).filter(Boolean).join(", ")}</span> : <span className="admin-customer-shop is-unlinked"><Unlink size={12} />Not linked</span>, <span className={`admin-customer-status ${active ? "is-active" : customer.status.toLowerCase() === "pending" ? "is-pending" : "is-inactive"}`}><i />{customer.status.charAt(0).toUpperCase() + customer.status.slice(1).replaceAll("_", " ")}</span>, <button type="button" onClick={() => setCustomerStatus(customer)} className={`admin-customer-action ${active ? "is-deactivate" : "is-activate"}`}>{active ? <Ban size={14} /> : <Check size={14} />}{active ? "Deactivate" : "Activate"}</button>];
          })} /> : <div className="admin-customers-message">No customers found. Try changing your search or filters.</div>}
    </section>
    <DataPagination page={page} pageCount={query.data?.pages ?? 1} pageSize={pageSize} pageSizeOptions={[4, 8, 12]} itemLabel="Customers" onPageChange={setPage} onPageSizeChange={(size) => { setPageSize(size); setPage(1); }} />
  </div>;
}
