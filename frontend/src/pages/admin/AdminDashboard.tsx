import { useState, type CSSProperties } from "react";
import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Activity, ArrowRight, BarChart3, Clock3, FileBarChart, Gift, Plus, Receipt, Store, Ticket, Users, Zap } from "lucide-react";
import { api, apiError } from "../../services/api";
import { ErrorState, Skeleton } from "../../components/ui";
import { ShopPageHero } from "../../components/ShopPageHero";
import adminHero from "../../assets/adminrewards.png";
import "./AdminDashboard.css";

type RecentTransaction = {
  _id: string;
  type: string;
  status: string;
  shopId?: { name?: string };
  customerId?: { name?: string };
  offerId?: { title?: string };
  stampsEarned?: number;
  createdAt: string;
};
type RewardItem = { status: "available" | "redeemed" | "expired" };
type ShopItem = { _id: string; name: string };

const panelClass = "rounded-[8px] border border-[#efdaf4] bg-white/90 p-3 shadow-[0_3px_12px_rgba(120,70,140,0.07)]";

export function AdminDashboard() {
  const [period, setPeriod] = useState("This Month");
  const query = useQuery({
    queryKey: ["admin-dashboard", period],
    queryFn: async () => (await api.get("/admin/dashboard", { params: { period } })).data.data,
  });
  const rewardsQuery = useQuery({
    queryKey: ["admin-dashboard-rewards"],
    queryFn: async () => (await api.get("/admin/rewards", { params: { page: 1, limit: 100 } })).data.data,
  });
  const shopsQuery = useQuery({
    queryKey: ["admin-dashboard-shops"],
    queryFn: async () => (await api.get("/admin/shops", { params: { page: 1, limit: 100 } })).data.data,
  });

  if (query.isLoading) return <Skeleton className="h-48" />;
  if (query.isError) return <ErrorState message={apiError(query.error)} />;

  const data = query.data;
  const transactions: RecentTransaction[] = Array.isArray(data.recent) ? data.recent : [];
  const rewards: RewardItem[] = Array.isArray(rewardsQuery.data?.items) ? rewardsQuery.data.items : [];
  const shops: ShopItem[] = Array.isArray(shopsQuery.data?.items) ? shopsQuery.data.items : [];
  const rewardCounts = {
    redeemed: rewards.filter((reward) => reward.status === "redeemed").length,
    available: rewards.filter((reward) => reward.status === "available").length,
    expired: rewards.filter((reward) => reward.status === "expired").length,
  };
  const rewardTotal = rewardCounts.redeemed + rewardCounts.available + rewardCounts.expired;
  const transactionCounts = new Map<string, number>();
  transactions.forEach((item) => {
    const name = item.shopId?.name;
    if (name) transactionCounts.set(name, (transactionCounts.get(name) ?? 0) + 1);
  });
  const topShops = [...shops]
    .sort((a, b) => (transactionCounts.get(b.name) ?? 0) - (transactionCounts.get(a.name) ?? 0))
    .slice(0, 2)
    .map((shop) => ({ ...shop, count: transactionCounts.get(shop.name) ?? 0 }));
  const chart = [
    { name: "Shops", value: data.chart?.shops ?? 0 },
    { name: "Customers", value: data.chart?.customers ?? 0 },
    { name: "Transactions", value: data.chart?.transactions ?? 0 },
    { name: "Redeemed", value: data.chart?.rewardsRedeemed ?? 0 },
    { name: "Offers", value: data.chart?.activeOffers ?? 0 },
  ];
  const stats = [
    { label: "Shops", value: data.shops ?? 0, delta: data.chart?.shops ?? 0, icon: Store, tone: "pink" },
    { label: "Customers", value: data.customers ?? 0, delta: data.chart?.customers ?? 0, icon: Users, tone: "purple" },
    { label: "Transactions", value: data.transactions ?? 0, delta: data.chart?.transactions ?? 0, icon: Receipt, tone: "green" },
    { label: "Rewards Redeemed", value: data.rewardsRedeemed ?? 0, delta: data.chart?.rewardsRedeemed ?? 0, icon: Gift, tone: "amber" },
    { label: "Active Offers", value: data.activeOffers ?? 0, delta: data.chart?.activeOffers ?? 0, icon: Ticket, tone: "purple" },
    { label: "Pending Shops", value: data.pendingShops ?? 0, delta: null, icon: Clock3, tone: "pink" },
  ];
  const tones: Record<string, { backgroundColor: string; color: string }> = {
    pink: { backgroundColor: "#fbe3f3", color: "#d52091" },
    purple: { backgroundColor: "#f0ddfb", color: "#9823d3" },
    green: { backgroundColor: "#dcf5eb", color: "#12a873" },
    amber: { backgroundColor: "#fff0dc", color: "#f28a20" },
  };
  const formatDate = (value: string) => new Date(value).toLocaleString("en-IN", {
    day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit", hour12: false,
  });
  const redeemedPct = rewardTotal ? (rewardCounts.redeemed / rewardTotal) * 100 : 0;
  const availablePct = rewardTotal ? (rewardCounts.available / rewardTotal) * 100 : 0;
  const rewardRing = "conic-gradient(#ce2bc9 0 " + redeemedPct + "%, #9e3de0 " + redeemedPct + "% " + (redeemedPct + availablePct) + "%, #fa77c4 " + (redeemedPct + availablePct) + "% 100%)";

  return (
    <div className="space-y-2.5 pb-2">
      <ShopPageHero title="Platform Overview" description="Shops, customers, and loyalty activity across the network." image={adminHero} imageAlt="Platform loyalty rewards overview" imageAlignRight />

      <section className="grid grid-cols-2 gap-2 sm:grid-cols-3 xl:grid-cols-6">
        {stats.map((item) => {
          const Icon = item.icon;
          return (
            <article key={item.label} className="admin-dashboard-stat flex min-h-[58px] items-center gap-2 overflow-hidden rounded-[8px] border border-[#efdaf4] bg-white/90 px-2.5 py-2 shadow-[0_3px_10px_rgba(120,70,140,0.06)]" style={{ "--stat-accent": tones[item.tone].color } as CSSProperties}>
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[7px]" style={tones[item.tone]}><Icon size={17} /></span>
              <span className="min-w-0">
                <span className="block truncate text-[9px] font-semibold leading-tight text-[#351044]">{item.label}</span>
                <span className="block text-base font-extrabold leading-tight text-[#291047]">{item.value}</span>
                {item.delta !== null && <span className="block text-[8px] font-bold text-[#159b6a]">↑ +{item.delta} this period</span>}
              </span>
            </article>
          );
        })}
      </section>

      <section className="admin-dashboard-activity">
        <article className={panelClass}>
          <div className="mb-2 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="flex h-7 w-7 items-center justify-center rounded-[6px] bg-[#f1defa] text-[#a51cc2]"><BarChart3 size={16} /></span>
              <div><h2 className="text-xs font-extrabold text-[#291047]">Network Activity</h2><p className="text-[8px] text-[#766380]">Activity during the selected period across the network.</p></div>
            </div>
            <select aria-label="Chart period" value={period} onChange={(event) => setPeriod(event.target.value)} className="h-7 rounded-[5px] border border-[#e8c8f1] bg-[#fff7ff] px-2 text-[9px] font-bold text-[#35124f]">
              <option>This Month</option><option>This Week</option><option>This Year</option>
            </select>
          </div>
          <div className="admin-dashboard-chart-area">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chart} margin={{ top: 4, right: 3, left: 0, bottom: 0 }} barCategoryGap="25%">
                <defs><linearGradient id="adminBarGradient" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#e333c6" /><stop offset="100%" stopColor="#9411b2" /></linearGradient></defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#eadced" vertical={false} />
                <XAxis dataKey="name" tick={{ fill: "#49365e", fontSize: 8 }} axisLine={{ stroke: "#eadced" }} tickLine={false} dy={4} />
                <YAxis allowDecimals={false} tick={{ fill: "#49365e", fontSize: 8 }} axisLine={false} tickLine={false} width={28} />
                <Tooltip cursor={{ fill: "rgba(192, 80, 190, 0.06)" }} contentStyle={{ borderRadius: 6, border: "1px solid #f0d8f1", fontSize: 9 }} />
                <Bar dataKey="value" fill="url(#adminBarGradient)" radius={[5, 5, 0, 0]} maxBarSize={48} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </article>

        <article className={panelClass + " admin-dashboard-quick-actions"}>
          <span className="absolute right-3 top-3 text-pink-500"><Zap size={15} /></span>
          <h2 className="mb-2 flex items-center gap-1.5 text-xs font-extrabold text-[#291047]"><Zap size={15} className="text-[#c323c6]" />Quick Actions</h2>
          <div className="grid grid-cols-2 gap-1.5">
            <Link to="/admin/shops/add" className="flex min-h-8 items-center gap-1.5 rounded-[6px] border border-[#ead0f1] bg-white/90 px-2 text-[9px] font-bold text-[#351044] shadow-sm hover:bg-[#fff3ff]"><Plus size={14} className="text-[#a51cc2]" />Add Shop</Link>
            <Link to="/admin/rewards" className="flex min-h-8 items-center gap-1.5 rounded-[6px] border border-[#ead0f1] bg-white/90 px-2 text-[9px] font-bold text-[#351044] shadow-sm hover:bg-[#fff3ff]"><Ticket size={14} className="text-[#a51cc2]" />Create Offer</Link>
            <Link to="/admin/reports" className="flex min-h-8 items-center gap-1.5 rounded-[6px] border border-[#ead0f1] bg-white/90 px-2 text-[9px] font-bold text-[#351044] shadow-sm hover:bg-[#fff3ff]"><FileBarChart size={14} className="text-[#a51cc2]" />View Reports</Link>
            <Link to="/admin/rewards" className="flex min-h-8 items-center gap-1.5 rounded-[6px] border border-[#ead0f1] bg-white/90 px-2 text-[9px] font-bold text-[#351044] shadow-sm hover:bg-[#fff3ff]"><Gift size={14} className="text-[#a51cc2]" />Manage Rewards</Link>
          </div>
        </article>
      </section>

      <section className="grid gap-2.5 lg:grid-cols-3">
        <article className={panelClass}>
          <div className="mb-3 flex items-center justify-between"><h2 className="flex items-center gap-1.5 text-sm font-extrabold text-[#291047]"><Activity size={17} className="text-[#b71bbd]" />Recent Transactions</h2><Link to="/admin/transactions" className="flex items-center gap-1 text-xs font-bold text-[#a10bae]">View all <ArrowRight size={13} /></Link></div>
          <div className="space-y-1.5">
            {transactions.slice(0, 2).map((item) => (
              <div key={item._id} className="flex min-h-12 items-center gap-2 rounded-[5px] border border-[#f0def3] bg-[#fffafd] px-2 py-1.5">
                <span className={"flex h-5 w-5 shrink-0 items-center justify-center rounded-[5px] " + (item.type === "redemption" ? "bg-pink-100 text-pink-600" : "bg-purple-100 text-purple-700")}>{item.type === "redemption" ? <Gift size={11} /> : <Ticket size={11} />}</span>
                <span className="min-w-0 flex-1"><span className="block truncate text-xs font-extrabold text-[#351044]">{item.type === "redemption" ? "Reward redeemed" : (item.stampsEarned ?? 1) + " loyalty stamp earned"}</span><span className="block truncate text-[11px] text-[#756381]">{item.shopId?.name ?? "Shop"} · {item.offerId?.title ?? item.customerId?.name ?? "Loyalty activity"}</span></span>
                <span className="shrink-0 text-[11px] text-[#756381]">{formatDate(item.createdAt)}</span>
                <span className="rounded-full bg-[#e2f7e9] px-2 py-1 text-[11px] font-bold text-[#25864c]">{item.status === "completed" ? "Completed" : item.status}</span>
              </div>
            ))}
            {transactions.length === 0 && <p className="py-5 text-center text-[9px] text-[#81728d]">No transactions yet.</p>}
          </div>
        </article>

        <article className={panelClass}>
          <h2 className="mb-3 flex items-center gap-1.5 text-sm font-extrabold text-[#291047]"><Gift size={17} className="text-[#c323c6]" />Rewards Overview</h2>
          <div className="flex items-center gap-3">
            <div className="relative h-[76px] w-[76px] shrink-0" style={{ borderRadius: "50%", background: rewardTotal ? rewardRing : "#eadcf1" }}>
              <div className="bg-white text-center" style={{ position: "absolute", top: 9, right: 9, bottom: 9, left: 9, borderRadius: "50%", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center" }}><span className="text-base font-extrabold text-[#291047]">{rewardTotal}</span><span className="text-[11px] text-[#766380]">Total</span></div>
            </div>
            <div className="min-w-0 flex-1 space-y-2 text-xs">
              {[
                { label: "Redeemed", value: rewardCounts.redeemed, color: "bg-[#ce2bc9]" },
                { label: "Available", value: rewardCounts.available, color: "bg-[#9e3de0]" },
                { label: "Expired", value: rewardCounts.expired, color: "bg-[#fa77c4]" },
              ].map((item) => <div key={item.label} className="flex items-center gap-1.5"><i className={"h-2 w-2 rounded-full " + item.color} /><span className="flex-1 text-[#554266]">{item.label}</span><b className="text-[#351044]">{item.value}</b><span className="w-6 text-right text-[#766380]">{rewardTotal ? Math.round((item.value / rewardTotal) * 100) : 0}%</span></div>)}
            </div>
          </div>
        </article>

        <article className={panelClass}>
          <div className="mb-3 flex items-center justify-between"><h2 className="flex items-center gap-1.5 text-sm font-extrabold text-[#291047]"><Store size={17} className="text-[#c323c6]" />Top Shops</h2><Link to="/admin/shops" className="flex items-center gap-1 text-xs font-bold text-[#a10bae]">View all <ArrowRight size={13} /></Link></div>
          <div className="space-y-1.5">
            {topShops.map((shop, index) => <div key={shop._id} className="flex min-h-10 items-center gap-2 rounded-[5px] border border-[#f0def3] bg-[#fffafd] px-2 py-1.5"><span className={"flex h-6 w-6 items-center justify-center rounded-full text-[11px] font-extrabold " + (index === 0 ? "bg-[#ffe9bf] text-[#d99116]" : "bg-[#eee5f5] text-[#927da3]")}>{index + 1}</span><span className="flex h-6 w-6 items-center justify-center rounded-[4px] bg-pink-100 text-pink-600"><Store size={13} /></span><span className="min-w-0 flex-1 truncate text-xs font-extrabold text-[#351044]">{shop.name}</span><span className="rounded-full bg-[#f2e5f8] px-2 py-1 text-[11px] font-bold text-[#75428b]">{shop.count} {shop.count === 1 ? "transaction" : "transactions"}</span></div>)}
            {!shopsQuery.isLoading && topShops.length === 0 && <p className="py-5 text-center text-[9px] text-[#81728d]">No shops yet.</p>}
          </div>
        </article>
      </section>
    </div>
  );
}
