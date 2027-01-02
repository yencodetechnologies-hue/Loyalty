import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Activity, ArrowLeftRight, CalendarDays, CircleDollarSign, Clock3, Gift, Layers3, QrCode, RefreshCw, Store, Ticket, UserRound } from "lucide-react";
import { ShopPageHero } from "../../components/ShopPageHero";
import { ShopPageStats, type ShopPageStat } from "../../components/ShopPageStats";
import { DataPagination } from "../../components/DataPagination";
import { DataTable } from "../../components/DataTable";
import { api } from "../../services/api";
import transactionHero from "../../assets/admintransaction.png";
import "./AdminTransactions.css";

type Transaction = {
  _id?: string;
  type: string;
  shopId?: { _id?: string; name?: string };
  customerId?: { name?: string; mobile?: string };
  offerId?: { title?: string };
  stampsEarned: number;
  createdAt: string;
};
type Shop = { _id: string; name: string };
type QrActivity = { _id?: string; customerId?: { name?: string }; verifiedByShopId?: { name?: string }; consumed: boolean; createdAt: string };
type PageData<T> = { items: T[]; total: number; pages: number };

function getDateRange(range: string) {
  if (range === "all") return {};
  const now = new Date();
  const from = new Date(now);
  if (range === "today") from.setHours(0, 0, 0, 0);
  else if (range === "month") from.setDate(1), from.setHours(0, 0, 0, 0);
  else if (range === "year") from.setMonth(0, 1), from.setHours(0, 0, 0, 0);
  return { from: from.toISOString(), to: now.toISOString() };
}

export function AdminTransactions() {
  const [search, setSearch] = useState("");
  const [type, setType] = useState("");
  const [shopId, setShopId] = useState("");
  const [range, setRange] = useState("all");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(50);
  const dateParams = getDateRange(range);

  const query = useQuery<PageData<Transaction>>({
    queryKey: ["admin-transactions", { search, type, shopId, range, page, limit: pageSize }],
    queryFn: async () => (await api.get("/admin/transactions", { params: { search, page, limit: pageSize, ...(type ? { type } : {}), ...(shopId ? { shopId } : {}), ...dateParams } })).data.data,
  });
  const qr = useQuery<PageData<QrActivity>>({
    queryKey: ["admin-qr"],
    queryFn: async () => (await api.get("/admin/qr-activity", { params: { limit: 20 } })).data.data,
  });
  const shopsQuery = useQuery<Shop[]>({
    queryKey: ["admin-transaction-shops"],
    queryFn: async () => (await api.get("/admin/shops", { params: { limit: 100 } })).data.data.items,
  });
  const summaryQuery = useQuery({
    queryKey: ["admin-transaction-summary"],
    queryFn: async () => {
      const [all, stamps, redemptions, activeShops] = await Promise.all([
        api.get("/admin/transactions", { params: { limit: 1 } }),
        api.get("/admin/transactions", { params: { type: "stamp", limit: 1 } }),
        api.get("/admin/transactions", { params: { type: "redemption", limit: 1 } }),
        api.get("/admin/shops", { params: { status: "active", limit: 1 } }),
      ]);
      return { total: all.data.data.total, stamps: stamps.data.data.total, redemptions: redemptions.data.data.total, activeShops: activeShops.data.data.total };
    },
  });

  const stats: ShopPageStat[] = [
    { label: "Total Transactions", value: summaryQuery.data?.total ?? "—", icon: ArrowLeftRight, tone: "purple" },
    { label: "Stamp Transactions", value: summaryQuery.data?.stamps ?? "—", icon: UserRound, tone: "green" },
    { label: "Redemptions", value: summaryQuery.data?.redemptions ?? "—", icon: Gift, tone: "orange" },
    { label: "Active Shops", value: summaryQuery.data?.activeShops ?? "—", icon: Store, tone: "pink" },
  ];
  const transactions = query.data?.items ?? [];
  const formatDate = (value: string) => new Date(value).toLocaleString("en-IN", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: false });

  return <div className="admin-transactions-page">
    <ShopPageHero title="Transactions" description="Loyalty stamps, adjustments, and redemptions across all shops." image={transactionHero} imageAlt="Transaction and QR code illustration" />
    <ShopPageStats stats={stats} label="Transactions" />

    <section className="admin-transactions-toolbar">
      <label className="admin-transactions-search"><span className="sr-only">Search transactions</span><Layers3 size={15} /><input type="search" placeholder="Search transactions..." value={search} onChange={(event) => { setSearch(event.target.value); setPage(1); }} /></label>
      <div className="admin-transactions-filters">
        <label><Activity size={14} /><select aria-label="Filter by transaction type" value={type} onChange={(event) => { setType(event.target.value); setPage(1); }}><option value="">All Types</option><option value="stamp">Stamp</option><option value="redemption">Redemption</option><option value="adjustment">Adjustment</option></select></label>
        <label><Store size={14} /><select aria-label="Filter by shop" value={shopId} onChange={(event) => { setShopId(event.target.value); setPage(1); }}><option value="">All Shops</option>{(shopsQuery.data ?? []).map((shop) => <option key={shop._id} value={shop._id}>{shop.name}</option>)}</select></label>
        <label><CalendarDays size={14} /><select aria-label="Filter by date" value={range} onChange={(event) => { setRange(event.target.value); setPage(1); }}><option value="all">All Time</option><option value="today">Today</option><option value="month">This Month</option><option value="year">This Year</option></select></label>
      </div>
    </section>

    <section className="admin-transactions-records">
      {query.isLoading ? <div className="admin-transactions-message">Loading transactions...</div>
        : query.isError ? <div className="admin-transactions-message is-error">Couldn't load transactions.</div>
        : transactions.length ? <DataTable compact bare wrapperClassName="admin-transactions-table-scroll" tableClassName="admin-transactions-table" columns={["Type", "Shop", "Customer", "Offer", "Stamps", "When"]} rows={transactions.map((item) => [<span className={`admin-transaction-type ${item.type}`}><i>{item.type === "redemption" ? <Gift size={12} /> : item.type === "adjustment" ? <CircleDollarSign size={12} /> : <Ticket size={12} />}</i>{item.type.charAt(0).toUpperCase() + item.type.slice(1)}</span>, <span className="admin-transaction-shop"><Store size={13} />{item.shopId?.name || "—"}</span>, <span className="admin-transaction-customer"><UserRound size={13} />{item.customerId?.name || "—"} {item.customerId?.mobile || ""}</span>, <span className="admin-transaction-offer"><span />{item.offerId?.title || "—"}</span>, <span className="admin-transaction-stamps">{item.stampsEarned ?? 0}</span>, <span className="admin-transaction-date"><CalendarDays size={13} />{formatDate(item.createdAt)}</span>])} /> : <div className="admin-transactions-message">No transactions found.</div>}
    </section>
    <DataPagination page={page} pageCount={query.data?.pages ?? 1} pageSize={pageSize} itemLabel="Transactions" onPageChange={setPage} onPageSizeChange={(size) => { setPageSize(size); setPage(1); }} />

    <section className="admin-qr-panel">
      <header><div className="admin-qr-title"><span><QrCode size={19} /></span><div><h2>QR Scanning Activity</h2><p>Real-time record of customer QR scans.</p></div></div><button type="button" onClick={() => qr.refetch()} disabled={qr.isFetching}><RefreshCw size={13} className={qr.isFetching ? "is-spinning" : ""} />Refresh</button></header>
      {qr.isLoading ? <div className="admin-qr-empty"><Clock3 size={28} /><b>Loading QR activity...</b></div>
        : qr.isError ? <div className="admin-qr-empty"><b>Couldn't load QR activity.</b></div>
        : qr.data?.items.length ? <DataTable compact bare wrapperClassName="admin-qr-table-scroll" tableClassName="admin-transactions-table" columns={["Customer", "Shop", "Used", "Created"]} rows={qr.data.items.map((item) => [item.customerId?.name || "—", item.verifiedByShopId?.name || "—", item.consumed ? "Yes" : "No", formatDate(item.createdAt)])} />
        : <div className="admin-qr-empty"><span><QrCode size={34} /></span><b>No QR activity</b><p>Generated customer QR codes appear here.</p></div>}
    </section>
  </div>;
}
