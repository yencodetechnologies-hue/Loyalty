import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import {
  Activity, ArrowRight, BarChart3, CreditCard, Gift, QrCode,
  ShoppingBag, Stamp, Store, Tag, Users,
} from "lucide-react";
import { api, apiError } from "../../services/api";
import { ErrorState, Skeleton } from "../../components/ui";
import { ShopQrPoster } from "./ShopQrPoster";

type Period = "month" | "week";
type DashboardActivity = {
  date: string;
  count: number;
};
type RecentActivity = {
  _id?: string;
  kind: "customer_joined" | "stamp_awarded" | "reward_redeemed" | "stamp_adjusted";
  createdAt: string;
  customerId?: { name?: string } | string;
  offerId?: { title?: string } | string;
  stampsEarned?: number;
};

function activityTime(value: string) {
  return new Intl.DateTimeFormat(undefined, { hour: "numeric", minute: "2-digit" }).format(new Date(value));
}

export function ShopDashboard() {
  const [showShopQr, setShowShopQr] = useState(false);
  const [period, setPeriod] = useState<Period>("month");
  const query = useQuery({
    queryKey: ["shop-dashboard", period],
    queryFn: async () => (await api.get("/shop/dashboard", { params: { period } })).data.data,
  });

  const data = query.data;
  const activity: DashboardActivity[] = data?.activity ?? [];
  const recent: RecentActivity[] = data?.recent ?? [];
  const chart = useMemo(() => {
    const width = 280;
    const height = 112;
    const left = 8;
    const right = width - 8;
    const top = 8;
    const bottom = height - 8;
    const max = Math.max(1, ...activity.map((item) => item.count));
    const points = activity.map((item, index) => {
      const x = activity.length < 2 ? width / 2 : left + (index / (activity.length - 1)) * (right - left);
      const y = bottom - (item.count / max) * (bottom - top);
      return { x, y, ...item };
    });
    const line = points.map((point) => `${point.x},${point.y}`).join(" ");
    return { width, height, bottom, points, line };
  }, [activity]);

  const visibleTicks = chart.points.filter((_, index) => {
    const stride = Math.max(1, Math.ceil(chart.points.length / 7));
    return index % stride === 0 || index === chart.points.length - 1;
  });

  if (query.isLoading) return <Skeleton className="h-[440px]" />;
  if (query.isError) return <ErrorState message={apiError(query.error)} />;
  if (!data) return <ErrorState message="Shop dashboard data is unavailable." />;

  const stats = [
    { label: "Total Customers", value: data.totalCustomers, icon: Users, tone: "purple" },
    { label: "Today's Customers", value: data.todayCustomers, icon: Store, tone: "pink" },
    { label: "Loyalty Cards", value: data.totalLoyaltyCards, icon: CreditCard, tone: "violet" },
    { label: "Active Offers", value: data.activeOffers, icon: Tag, tone: "purple" },
    { label: "Stamps Awarded", value: data.stampsAwarded, icon: Stamp, tone: "pink" },
    { label: "Rewards Available", value: data.rewardsAvailable, icon: Gift, tone: "violet" },
    { label: "Rewards Redeemed", value: data.rewardsRedeemed, icon: Gift, tone: "pink" },
  ];
  return (
    <div className="space-y-3.5 text-[#392044]">
      <section className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#ae36b6]">Loyalty Rewards</p>
          <h1 className="mt-0.5 text-lg font-bold leading-tight text-[#3c164f]">Your Shop at a Glance</h1>
          <p className="mt-0.5 text-[11px] text-[#927d99]">Key numbers from your loyalty programme.</p>
        </div>
        <div className="flex items-center gap-2">
          <label className="flex h-8 items-center gap-1.5 rounded-lg border border-[#efd9f5] bg-white px-2 text-[11px] font-semibold text-[#54206c] shadow-sm">
            <Activity size={13} />
            <select aria-label="Dashboard activity period" value={period} onChange={(event) => setPeriod(event.target.value as Period)} className="max-w-[92px] bg-transparent outline-none">
              <option value="month">This Month</option>
              <option value="week">This Week</option>
            </select>
          </label>
          <button type="button" onClick={() => setShowShopQr(true)} className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-gradient-to-r from-[#a20bc4] to-[#cf10bf] px-2.5 text-[11px] font-semibold text-white shadow-[0_4px_10px_rgba(161,0,190,0.15)] hover:brightness-105">
            <QrCode size={14} /> Shop QR
          </button>
        </div>
      </section>

      <section aria-label="Shop statistics" className="grid grid-cols-2 gap-2 sm:grid-cols-3 xl:grid-cols-4">
        {stats.map((stat) => {
          const Icon = stat.icon;
          const tone = stat.tone === "pink"
            ? "bg-[#fde4f4] text-[#e3239c]"
            : stat.tone === "violet"
              ? "bg-[#eee5ff] text-[#9a20da]"
              : "bg-[#f1dcfb] text-[#a20bd2]";
          return (
            <article key={stat.label} className="relative flex min-h-[62px] items-center gap-2 overflow-hidden rounded-xl border border-[#efdaf4] bg-white px-2.5 py-2 shadow-[0_3px_10px_rgba(120,70,140,0.05)]">
              <span className={`grid h-8 w-8 shrink-0 place-items-center rounded-[9px] ${tone}`}><Icon size={16} strokeWidth={2.5} /></span>
              <span className="relative z-[1] min-w-0">
                <strong className="block text-base font-bold leading-none text-[#3b164d]">{stat.value ?? 0}</strong>
                <span className="mt-1 block truncate text-[10px] font-medium text-[#806b8a]">{stat.label}</span>
              </span>
              <span aria-hidden="true" className={`absolute -bottom-4 right-0 h-8 w-16 -rotate-12 rounded-full opacity-45 ${stat.tone === "pink" ? "bg-pink-200" : stat.tone === "violet" ? "bg-violet-200" : "bg-purple-200"}`} />
            </article>
          );
        })}
      </section>

      <section className="grid gap-2.5 xl:grid-cols-12">
        <article className="rounded-xl border border-[#efdcf3] bg-white p-3 shadow-[0_4px_14px_rgba(120,70,140,0.06)] xl:col-span-5">
          <div className="mb-2 flex items-center gap-2">
            <span className="grid h-7 w-7 place-items-center rounded-lg bg-[#f3e4fb] text-[#a20bc4]"><Users size={15} /></span>
            <div><h2 className="text-xs font-bold text-[#351348]">Customer Activity</h2><p className="text-[9px] text-[#8b7992]">Customers active by day</p></div>
          </div>
          {activity.length ? (
            <div className="min-w-0">
              <svg viewBox={`0 0 ${chart.width} ${chart.height}`} role="img" aria-label={`Daily active customers for ${period === "month" ? "this month" : "this week"}`} className="h-[112px] w-full overflow-visible">
                <defs><linearGradient id="shopActivityFill" x1="0" x2="0" y1="0" y2="1"><stop offset="0%" stopColor="#d848e5" stopOpacity="0.2" /><stop offset="100%" stopColor="#d848e5" stopOpacity="0.01" /></linearGradient></defs>
                {[0, 1, 2, 3].map((line) => {
                  const y = 8 + line * ((chart.bottom - 8) / 3);
                  return <line key={line} x1="8" x2={chart.width - 8} y1={y} y2={y} stroke="#f0e5f3" strokeDasharray="3 4" />;
                })}
                {chart.points.length > 1 && <polygon points={`${chart.line} ${chart.width - 8},${chart.bottom} 8,${chart.bottom}`} fill="url(#shopActivityFill)" />}
                {chart.points.length > 1 && <polyline points={chart.line} fill="none" stroke="#b41bd1" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />}
                {chart.points.map((point) => <circle key={point.date} cx={point.x} cy={point.y} r="3.2" fill="white" stroke="#b41bd1" strokeWidth="2.5" />)}
              </svg>
              <div className="relative mt-1 h-3 text-[8px] text-[#76657e]">
                {visibleTicks.map((point) => <span key={point.date} className="absolute -translate-x-1/2" style={{ left: `${(point.x / chart.width) * 100}%` }}>{period === "week" ? new Date(`${point.date}T00:00:00`).toLocaleDateString(undefined, { weekday: "short" }) : new Date(`${point.date}T00:00:00`).getDate()}</span>)}
              </div>
            </div>
          ) : <p className="flex h-[125px] items-center justify-center text-[11px] text-[#8b7992]">No customer activity in this period.</p>}
        </article>

        <article className="rounded-xl border border-[#efdcf3] bg-white p-3 shadow-[0_4px_14px_rgba(120,70,140,0.06)] xl:col-span-4">
          <div className="mb-2 flex items-center gap-2">
            <span className="grid h-7 w-7 place-items-center rounded-lg bg-[#f3e4fb] text-[#a20bc4]"><Activity size={15} /></span>
            <div><h2 className="text-xs font-bold text-[#351348]">Recent Activity</h2><p className="text-[9px] text-[#8b7992]">Latest shop activity in this period</p></div>
          </div>
          {recent.length ? <ul className="space-y-1.5">
            {recent.map((item, index) => {
              const customerName = typeof item.customerId === "object" ? item.customerId?.name : undefined;
              const offerTitle = typeof item.offerId === "object" ? item.offerId?.title : undefined;
              const details = item.kind === "customer_joined" ? "New customer joined" : item.kind === "stamp_awarded" ? "Stamp awarded" : item.kind === "reward_redeemed" ? "Reward redeemed" : "Stamp adjusted";
              const Icon = item.kind === "customer_joined" ? Users : item.kind === "stamp_awarded" || item.kind === "stamp_adjusted" ? Stamp : Gift;
              const iconTone = item.kind === "customer_joined" ? "bg-[#f0e2ff] text-[#a20bd2]" : item.kind === "reward_redeemed" ? "bg-[#ffe3f1] text-[#e3239c]" : "bg-[#fce5f4] text-[#df287e]";
              return <li key={item._id ?? `${item.kind}-${item.createdAt}-${index}`} className="flex items-center gap-2 rounded-lg border border-[#f5e8f6] bg-[#fffaff] px-2 py-1.5">
                <span className={`grid h-7 w-7 shrink-0 place-items-center rounded-lg ${iconTone}`}><Icon size={14} /></span>
                <span className="min-w-0 flex-1"><strong className="block truncate text-[10px] font-bold text-[#36164a]">{details}{customerName ? ` · ${customerName}` : ""}</strong><span className="block truncate text-[9px] text-[#88758f]">{offerTitle ?? new Date(item.createdAt).toLocaleDateString()} · {activityTime(item.createdAt)}</span></span>
                <ArrowRight size={13} className="shrink-0 text-[#8b559d]" />
              </li>;
            })}
          </ul> : <p className="flex min-h-[128px] items-center justify-center text-center text-[11px] text-[#8b7992]">No activity recorded in this period.</p>}
        </article>

        <article className="rounded-xl border border-[#efdcf3] bg-white p-3 shadow-[0_4px_14px_rgba(120,70,140,0.06)] xl:col-span-3">
          <div className="mb-2 flex items-center gap-2">
            <span className="grid h-7 w-7 place-items-center rounded-lg bg-[#fce7f4] text-[#df258f]"><ShoppingBag size={15} /></span>
            <div><h2 className="text-xs font-bold text-[#351348]">Quick Actions</h2><p className="text-[9px] text-[#8b7992]">Manage your shop quickly.</p></div>
          </div>
          <div className="space-y-1.5">
            <Link to="/shop/offers/create" className="flex h-8 items-center justify-between rounded-lg border border-[#f0ddf4] bg-[#fbf2ff] px-2 text-[10px] font-semibold text-[#43165e] hover:bg-[#f6e4fc]"><span className="flex items-center gap-2"><Tag size={14} className="text-[#bd20bc]" />Create Offer</span><ArrowRight size={13} /></Link>
            <Link to="/shop/customers" className="flex h-8 items-center justify-between rounded-lg border border-[#f0ddf4] bg-[#fbf2ff] px-2 text-[10px] font-semibold text-[#43165e] hover:bg-[#f6e4fc]"><span className="flex items-center gap-2"><Users size={14} className="text-[#e22a9b]" />View Customers</span><ArrowRight size={13} /></Link>
            <Link to="/shop/reports" className="flex h-8 items-center justify-between rounded-lg border border-[#f0ddf4] bg-[#fbf2ff] px-2 text-[10px] font-semibold text-[#43165e] hover:bg-[#f6e4fc]"><span className="flex items-center gap-2"><BarChart3 size={14} className="text-[#a20bd2]" />View Reports</span><ArrowRight size={13} /></Link>
          </div>
        </article>
      </section>

      {showShopQr && <ShopQrPoster onClose={() => setShowShopQr(false)} />}
    </div>
  );
}
