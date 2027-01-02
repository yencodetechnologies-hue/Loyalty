import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeftRight, ArrowUpRight, CalendarDays, Check, CircleCheck, Download, Gift, Layers3, Receipt, Search, Store, Ticket, Users } from "lucide-react";
import { ShopPageHero } from "../../components/ShopPageHero";
import { ShopPageStats, type ShopPageStat } from "../../components/ShopPageStats";
import { DataPagination } from "../../components/DataPagination";
import { api, downloadExport } from "../../services/api";
import reportHero from "../../assets/adminreports.png";
import "./AdminReports.css";

type ReportRow = Record<string, unknown>;
type ReportType = "transactions" | "redemptions" | "customers" | "shops";
type Shop = { _id: string; name: string };
type ReportData = { rows: ReportRow[]; summary?: Record<string, number> };

function getValue(row: ReportRow, keys: string[]) {
  for (const key of keys) {
    const value = row[key];
    if (value !== undefined && value !== null && value !== "") return value;
  }
  return "";
}

function formatDate(value: unknown) {
  if (!value) return "—";
  const date = new Date(String(value));
  if (Number.isNaN(date.getTime())) return String(value);
  return date.toLocaleString("en-IN", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });
}

export function AdminReports() {
  const [type, setType] = useState<ReportType>("transactions");
  const [search, setSearch] = useState("");
  const [shop, setShop] = useState("");
  const [transactionType, setTransactionType] = useState("");
  const [status, setStatus] = useState("");
  const [dateRange, setDateRange] = useState("30");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(50);

  const query = useQuery<ReportData>({
    queryKey: ["admin-reports", type],
    queryFn: async () => (await api.get("/admin/reports", { params: { type } })).data.data,
  });
  const shopsQuery = useQuery<Shop[]>({
    queryKey: ["admin-report-shops"],
    queryFn: async () => (await api.get("/admin/shops", { params: { limit: 100 } })).data.data.items,
  });

  const rows = query.data?.rows ?? [];
  const filteredRows = useMemo(() => {
    const searchValue = search.trim().toLowerCase();
    const cutoff = dateRange === "all" ? null : new Date(Date.now() - Number(dateRange) * 24 * 60 * 60 * 1000);
    return rows.filter((row) => {
      const customer = String(getValue(row, ["customer", "customerName", "customer_name", "name"]));
      const shopName = String(getValue(row, ["shop", "shopName", "shop_name"]));
      const id = String(getValue(row, ["transactionId", "transaction_id", "id", "_id"]));
      const rowType = String(getValue(row, ["type", "transactionType", "transaction_type"]));
      const rowStatus = String(getValue(row, ["status"]) || "Completed");
      const date = getValue(row, ["createdAt", "date", "timestamp", "transactionDate", "redeemedAt"]);
      const matchesSearch = !searchValue || [customer, shopName, id, rowType, String(getValue(row, ["offer", "title", "mobile"]))].some((value) => value.toLowerCase().includes(searchValue));
      const matchesShop = !shop || shopName === (shopsQuery.data ?? []).find((item) => item._id === shop)?.name;
      const matchesType = !transactionType || rowType.toLowerCase() === transactionType;
      const matchesStatus = !status || rowStatus.toLowerCase() === status;
      const matchesDate = !cutoff || !date || new Date(String(date)) >= cutoff;
      return matchesSearch && matchesShop && matchesType && matchesStatus && matchesDate;
    });
  }, [rows, search, shop, transactionType, status, dateRange, shopsQuery.data]);

  const pageCount = Math.max(1, Math.ceil(filteredRows.length / pageSize));
  const safePage = Math.min(page, pageCount);
  const visibleRows = filteredRows.slice((safePage - 1) * pageSize, safePage * pageSize);
  const summary = query.data?.summary ?? {};
  const metrics: ShopPageStat[] = [
    { label: "Total Shops", value: summary.totalShops ?? "—", icon: Store, tone: "purple" },
    { label: "Total Customers", value: summary.totalCustomers ?? "—", icon: Users, tone: "green" },
    { label: "Total Transactions", value: summary.totalTransactions ?? "—", icon: Receipt, tone: "purple" },
    { label: "Rewards Redeemed", value: summary.rewardsRedeemed ?? "—", icon: Gift, tone: "pink" },
    { label: "Stamps Issued", value: summary.stampsIssued ?? "—", icon: Ticket, tone: "purple" },
  ];
  const tabs: { label: string; type: ReportType; icon: typeof Receipt; transactionType?: string }[] = [
    { label: "Transactions", type: "transactions", icon: Receipt },
    { label: "Rewards", type: "redemptions", icon: Gift },
    { label: "Stamps", type: "transactions", icon: Ticket, transactionType: "stamp" },
    { label: "Customers", type: "customers", icon: Users },
    { label: "Shops", type: "shops", icon: Store },
  ];
  const selectedTab = tabs.find((tab) => tab.type === type && (tab.transactionType ?? "") === transactionType) ?? tabs[0];
  const title = selectedTab.label === "Rewards" ? "Rewards Report" : `${selectedTab.label} Report`;

  function selectTab(tab: (typeof tabs)[number]) {
    setType(tab.type);
    setTransactionType(tab.transactionType ?? "");
    setPage(1);
  }

  return <div className="admin-reports-page">
    <ShopPageHero title="Reports" description="Export platform activity to CSV or Excel." image={reportHero} imageAlt="Platform reports illustration" />
    <ShopPageStats stats={metrics} label="Reports" />

    <section className="admin-report-actions">
      <nav aria-label="Report type">{tabs.map((tab) => { const Icon = tab.icon; const active = selectedTab === tab; return <button key={tab.label} type="button" aria-pressed={active} className={active ? "is-active" : ""} onClick={() => selectTab(tab)}><Icon size={13} />{tab.label}</button>; })}</nav>
      <div><button type="button" onClick={() => downloadExport(`/admin/reports/export?type=${type}&format=csv`, `${type}.csv`)}><Download size={13} />Export CSV</button><button type="button" className="export-primary" onClick={() => downloadExport(`/admin/reports/export?type=${type}&format=xlsx`, `${type}.xlsx`)}><Download size={13} />Export Excel</button></div>
    </section>

    <section className="admin-report-filters">
      <label className="admin-report-search"><Search size={14} /><input type="search" placeholder="Search by transaction ID, customer or shop..." value={search} onChange={(event) => { setSearch(event.target.value); setPage(1); }} /></label>
      <label><Store size={13} /><select aria-label="Filter reports by shop" value={shop} onChange={(event) => { setShop(event.target.value); setPage(1); }}><option value="">All Shops</option>{(shopsQuery.data ?? []).map((item) => <option key={item._id} value={item._id}>{item.name}</option>)}</select></label>
      <label><ArrowLeftRight size={13} /><select aria-label="Filter reports by transaction type" value={transactionType} onChange={(event) => { setTransactionType(event.target.value); setPage(1); }}><option value="">All Types</option><option value="stamp">Stamp</option><option value="redemption">Redemption</option><option value="adjustment">Adjustment</option></select></label>
      <label><CircleCheck size={13} /><select aria-label="Filter reports by status" value={status} onChange={(event) => { setStatus(event.target.value); setPage(1); }}><option value="">All Status</option><option value="completed">Completed</option><option value="pending">Pending</option><option value="failed">Failed</option></select></label>
      <label><CalendarDays size={13} /><select aria-label="Filter reports by date range" value={dateRange} onChange={(event) => { setDateRange(event.target.value); setPage(1); }}><option value="30">Last 30 Days</option><option value="7">Last 7 Days</option><option value="90">Last 90 Days</option><option value="all">All Time</option></select></label>
    </section>

    <section className="admin-report-table-card">
      <header><span><Receipt size={18} /></span><div><h2>{title}</h2><p>A detailed report of all loyalty activity across shops.</p></div></header>
      {query.isLoading ? <div className="admin-report-message">Loading report...</div> : query.isError ? <div className="admin-report-message is-error">Unable to load report data. Please try again.<button type="button" onClick={() => query.refetch()}>Retry</button></div> : visibleRows.length ? <div className="admin-report-scroll"><table><thead><tr><th>#</th><th>Transaction ID</th><th>Customer</th><th>Shop</th><th>Type</th><th>Details</th><th>Date &amp; Time</th><th>Status</th></tr></thead><tbody>{visibleRows.map((row, index) => {
        const id = String(getValue(row, ["transactionId", "transaction_id", "id", "_id"]));
        const customer = String(getValue(row, ["customer", "customerName", "customer_name", "name"]));
        const shopName = String(getValue(row, ["shop", "shopName", "shop_name"]));
        const rowType = String(getValue(row, ["type", "transactionType", "transaction_type"]) || (type === "redemptions" ? "Redemption" : type));
        const details = String(getValue(row, ["details", "description", "offer", "reward", "category", "city"]));
        const date = getValue(row, ["createdAt", "date", "timestamp", "transactionDate", "redeemedAt"]);
        const rowStatus = String(getValue(row, ["status"]) || "Completed");
        const redemption = rowType.toLowerCase().includes("redeem");
        return <tr key={id || index}><td>{(safePage - 1) * pageSize + index + 1}</td><td className="report-id">{id || "—"}</td><td><span className="report-customer"><i>{customer.slice(0, 1).toUpperCase() || "—"}</i>{customer || "—"}</span></td><td><span className="report-shop"><Store size={12} />{shopName || "—"}</span></td><td><span className={`report-type ${redemption ? "is-redemption" : ""}`}>{redemption ? <Gift size={12} /> : <Ticket size={12} />}{rowType}</span></td><td>{details || "—"}</td><td><span className="report-date"><CalendarDays size={12} />{formatDate(date)}</span></td><td><span className="report-status"><Check size={12} />{rowStatus}</span></td></tr>;
      })}</tbody></table></div> : <div className="admin-report-message"><Layers3 size={25} /><b>No report data</b><span>Choose a report type or adjust your filters to view activity.</span></div>}
      <DataPagination page={safePage} pageCount={pageCount} pageSize={pageSize} itemLabel="Transactions" onPageChange={setPage} onPageSizeChange={(size) => { setPageSize(size); setPage(1); }} />
    </section>
  </div>;
}
