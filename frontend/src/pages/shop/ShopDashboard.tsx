import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import {
  Activity, ArrowRight, BarChart3, CalendarDays, CreditCard, Gift, QrCode,
  Rocket, ShoppingBag, Stamp, Tag, Users,
} from "lucide-react";
import rewardsHero from "../../assets/adminrewards.png";
import { ShopPageHero } from "../../components/ShopPageHero";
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
    { label: "Loyalty Cards", value: data.totalLoyaltyCards, icon: CreditCard, tone: "pink" },
    { label: "Active Offers", value: data.activeOffers, icon: Tag, tone: "violet" },
    { label: "Stamps Awarded", value: data.stampsAwarded, icon: Stamp, tone: "pink" },
    { label: "Rewards Available", value: data.rewardsAvailable, icon: Gift, tone: "purple" },
  ];
  return (
    <div className="space-y-3 text-[#392044] lg:flex lg:min-h-[calc(100vh-var(--lr-header-height)-2.5rem)] lg:flex-col lg:gap-3 lg:space-y-0">
      <ShopPageHero
        title="Your Shop at a Glance"
        description="Key numbers from your loyalty programme."
        image={rewardsHero}
        imageAlt="Gift and loyalty reward"
      />

      <section className="flex items-center justify-between gap-2">
        <label className="flex h-9 items-center gap-2 rounded-[5px] border border-[#ead7f4] bg-white px-3 text-xs font-semibold text-[#54206c] shadow-[0_2px_6px_rgba(120,70,140,0.05)]">
          <CalendarDays size={15} />
          <select aria-label="Dashboard activity period" value={period} onChange={(event) => setPeriod(event.target.value as Period)} className="max-w-[92px] bg-transparent outline-none">
            <option value="month">This Month</option>
            <option value="week">This Week</option>
          </select>
        </label>
        <button type="button" onClick={() => setShowShopQr(true)} className="inline-flex h-9 items-center gap-2 rounded-[5px] bg-gradient-to-r from-[#a20bc4] to-[#cf10bf] px-4 text-xs font-semibold text-white shadow-[0_3px_8px_rgba(161,0,190,0.15)] hover:brightness-105">
          <QrCode size={15} /> Shop QR
        </button>
      </section>

      <section aria-label="Shop statistics" className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-5">
        {stats.map((stat) => {
          const Icon = stat.icon;
          const tone = stat.tone === "pink"
            ? "bg-[#fde4f4] text-[#e3239c]"
            : stat.tone === "violet"
              ? "bg-[#eee5ff] text-[#9a20da]"
              : "bg-[#f1dcfb] text-[#a20bd2]";
          return (
            <article key={stat.label} className="relative flex min-h-[72px] items-center gap-3 overflow-hidden rounded-[5px] border border-[#efdaf4] bg-white px-3 py-2 shadow-[0_3px_10px_rgba(120,70,140,0.05)]">
              <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-[5px] ${tone}`}><Icon size={19} strokeWidth={2.5} /></span>
              <span className="relative z-[1] min-w-0">
                <strong className="block text-xl font-bold leading-none text-[#3b164d]">{stat.value ?? 0}</strong>
                <span className="mt-1 block truncate text-xs font-medium text-[#806b8a]">{stat.label}</span>
              </span>
              <span aria-hidden="true" className={`absolute -bottom-4 right-0 h-8 w-16 -rotate-12 rounded-full opacity-45 ${stat.tone === "pink" ? "bg-pink-200" : stat.tone === "violet" ? "bg-violet-200" : "bg-purple-200"}`} />
            </article>
          );
        })}
      </section>

      <section className="grid gap-3 xl:grid-cols-12 lg:flex-1 lg:auto-rows-fr">
        <article className="rounded-[5px] border border-[#efdcf3] bg-white p-3 shadow-[0_4px_14px_rgba(120,70,140,0.06)] xl:col-span-5 lg:flex lg:flex-col">
          <div className="mb-2 flex items-center gap-2">
            <span className="grid h-9 w-9 place-items-center rounded-[5px] bg-[#f3e4fb] text-[#a20bc4]"><Users size={19} /></span>
            <div><h2 className="text-sm font-bold text-[#351348]">Customer Activity</h2><p className="text-[10px] text-[#8b7992]">Customers active by day</p></div>
          </div>
          {activity.length ? (
            <div className="min-w-0">
              <svg viewBox={`0 0 ${chart.width} ${chart.height}`} role="img" aria-label={`Daily active customers for ${period === "month" ? "this month" : "this week"}`} className="h-[150px] w-full overflow-visible">
                <defs><linearGradient id="shopActivityFill" x1="0" x2="0" y1="0" y2="1"><stop offset="0%" stopColor="#d848e5" stopOpacity="0.2" /><stop offset="100%" stopColor="#d848e5" stopOpacity="0.01" /></linearGradient></defs>
                {[0, 1, 2, 3].map((line) => {
                  const y = 8 + line * ((chart.bottom - 8) / 3);
                  return <line key={line} x1="8" x2={chart.width - 8} y1={y} y2={y} stroke="#f0e5f3" strokeDasharray="3 4" />;
                })}
                <text x="1" y="12" fill="#7c6687" fontSize="8">{Math.max(1, ...activity.map((item) => item.count))}</text>
                <text x="1" y={chart.bottom} fill="#7c6687" fontSize="8">0</text>
                {chart.points.length > 1 && <polygon points={`${chart.line} ${chart.width - 8},${chart.bottom} 8,${chart.bottom}`} fill="url(#shopActivityFill)" />}
                {chart.points.length > 1 && <polyline points={chart.line} fill="none" stroke="#b41bd1" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />}
              </svg>
              <div className="relative mt-1 h-3 text-[9px] text-[#76657e]">
                {visibleTicks.map((point) => <span key={point.date} className="absolute -translate-x-1/2" style={{ left: `${(point.x / chart.width) * 100}%` }}>{period === "week" ? new Date(`${point.date}T00:00:00`).toLocaleDateString(undefined, { weekday: "short" }) : new Date(`${point.date}T00:00:00`).getDate()}</span>)}
              </div>
            </div>
          ) : <p className="flex h-[150px] items-center justify-center text-xs text-[#8b7992]">No customer activity in this period.</p>}
        </article>

        <article className="rounded-[5px] border border-[#efdcf3] bg-white p-3 shadow-[0_4px_14px_rgba(120,70,140,0.06)] xl:col-span-4 lg:flex lg:flex-col">
          <div className="mb-2 flex items-center gap-2">
            <span className="grid h-9 w-9 place-items-center rounded-[5px] bg-[#f3e4fb] text-[#a20bc4]"><Activity size={19} /></span>
            <div className="min-w-0 flex-1"><h2 className="text-sm font-bold text-[#351348]">Recent Activity</h2><p className="text-[10px] text-[#8b7992]">Latest shop activity in this period</p></div>
            <Link to="/shop/reports" className="shrink-0 text-[10px] font-semibold text-[#a20bc4] hover:text-[#e3239c]">View All →</Link>
          </div>
          {recent.length ? <ul className="space-y-2">
            {recent.map((item, index) => {
              const customerName = typeof item.customerId === "object" ? item.customerId?.name : undefined;
              const offerTitle = typeof item.offerId === "object" ? item.offerId?.title : undefined;
              const details = item.kind === "customer_joined" ? "New customer joined" : item.kind === "stamp_awarded" ? "Stamp awarded" : item.kind === "reward_redeemed" ? "Reward redeemed" : "Stamp adjusted";
              const Icon = item.kind === "customer_joined" ? Users : item.kind === "stamp_awarded" || item.kind === "stamp_adjusted" ? Stamp : Gift;
              const iconTone = item.kind === "customer_joined" ? "bg-[#f0e2ff] text-[#a20bd2]" : item.kind === "reward_redeemed" ? "bg-[#ffe3f1] text-[#e3239c]" : "bg-[#fce5f4] text-[#df287e]";
              return <li key={item._id ?? `${item.kind}-${item.createdAt}-${index}`} className="flex items-center gap-2 rounded-[5px] border border-[#f5e8f6] bg-[#fffaff] px-2.5 py-2">
                <span className={`grid h-9 w-9 shrink-0 place-items-center rounded-[5px] ${iconTone}`}><Icon size={17} /></span>
                <span className="min-w-0 flex-1"><strong className="block truncate text-xs font-bold text-[#36164a]">{details}{customerName ? ` · ${customerName}` : ""}</strong><span className="block truncate text-[10px] text-[#88758f]">{offerTitle ?? new Date(item.createdAt).toLocaleDateString()} · {activityTime(item.createdAt)}</span></span>
                <ArrowRight size={15} className="shrink-0 text-[#8b559d]" />
              </li>;
            })}
          </ul> : <p className="flex min-h-[128px] items-center justify-center text-center text-xs text-[#8b7992]">No activity recorded in this period.</p>}
        </article>

        <article className="rounded-[5px] border border-[#efdcf3] bg-white p-3 shadow-[0_4px_14px_rgba(120,70,140,0.06)] xl:col-span-3 lg:flex lg:flex-col">
          <div className="mb-2 flex items-center gap-2">
            <span className="grid h-9 w-9 place-items-center rounded-[5px] bg-[#fce7f4] text-[#df258f]"><Rocket size={19} /></span>
            <div><h2 className="text-sm font-bold text-[#351348]">Quick Actions</h2><p className="text-[10px] text-[#8b7992]">Manage your shop quickly.</p></div>
          </div>
          <div className="space-y-2">
            <Link to="/shop/offers/create" className="flex h-10 items-center justify-between rounded-[5px] border border-[#f0ddf4] bg-[#fbf2ff] px-2.5 text-xs font-semibold text-[#43165e] hover:bg-[#f6e4fc]"><span className="flex items-center gap-2"><Tag size={16} className="text-[#bd20bc]" />Create Offer</span><ArrowRight size={15} /></Link>
            <Link to="/shop/customers" className="flex h-10 items-center justify-between rounded-[5px] border border-[#f0ddf4] bg-[#fbf2ff] px-2.5 text-xs font-semibold text-[#43165e] hover:bg-[#f6e4fc]"><span className="flex items-center gap-2"><Users size={16} className="text-[#e22a9b]" />View Customers</span><ArrowRight size={15} /></Link>
            <Link to="/shop/reports" className="flex h-10 items-center justify-between rounded-[5px] border border-[#f0ddf4] bg-[#fbf2ff] px-2.5 text-xs font-semibold text-[#43165e] hover:bg-[#f6e4fc]"><span className="flex items-center gap-2"><BarChart3 size={16} className="text-[#a20bd2]" />View Reports</span><ArrowRight size={15} /></Link>
          </div>
        </article>
      </section>

      {showShopQr && <ShopQrPoster onClose={() => setShowShopQr(false)} />}
    </div>
  );
}
