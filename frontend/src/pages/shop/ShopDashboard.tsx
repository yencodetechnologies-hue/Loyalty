import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import {
  Activity, ArrowRight, BarChart3, CalendarDays, Gift, QrCode, Receipt,
  Rocket, Stamp, Tag, Users,
} from "lucide-react";
import rewardsHero from "../../assets/adminrewards.png";
import { ShopPageHero } from "../../components/ShopPageHero";
import { ShopPageStats, type ShopPageStat } from "../../components/ShopPageStats";
import { api, apiError } from "../../services/api";
import { ErrorState, Skeleton } from "../../components/ui";
import { ShopQrPoster } from "./ShopQrPoster";

type Period = "month" | "3months" | "6months" | "year" | "week" | "today";
const periodLabels: Record<Period, string> = {
  month: "1 Month",
  "3months": "3 Months",
  "6months": "6 Months",
  year: "1 Year",
  week: "1 Week",
  today: "Today",
};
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
  stampsBefore?: number;
  stampsAfter?: number;
};
type DashboardData = {
  totalCustomers: number;
  activeOffers: number;
  totalTransactions: number;
  rewardsRedeemed: number;
  activity: DashboardActivity[];
  recent: RecentActivity[];
};

const emptyActivity: DashboardActivity[] = [];
const emptyRecent: RecentActivity[] = [];

function activityTime(value: string) {
  return new Intl.DateTimeFormat(undefined, { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" }).format(new Date(value));
}

function activityDate(value: string) {
  return new Intl.DateTimeFormat(undefined, { month: "short", day: "numeric", timeZone: "UTC" }).format(new Date(`${value}T00:00:00Z`));
}

function activityScale(activity: DashboardActivity[]) {
  const maximum = Math.max(0, ...activity.map((item) => item.count));
  if (maximum === 0) return { max: 0, ticks: [0] };

  const step = Math.max(1, Math.round(maximum / 5));
  const tickMax = Math.max(step * 5, Math.ceil(maximum / step) * step);
  const max = tickMax + step;
  const ticks = Array.from({ length: tickMax / step + 1 }, (_, index) => index * step);
  return { max, ticks };
}

export function ShopDashboard() {
  const [showShopQr, setShowShopQr] = useState(false);
  const [period, setPeriod] = useState<Period>("month");
  const query = useQuery({
    queryKey: ["shop-dashboard", period],
    queryFn: async () => (await api.get("/shop/dashboard", { params: { period } })).data.data as DashboardData,
    refetchInterval: 30_000,
  });

  const data = query.data;
  const activity = data?.activity ?? emptyActivity;
  const recent = data?.recent ?? emptyRecent;
  const chartScale = useMemo(() => activityScale(activity), [activity]);
  const dateTicks = useMemo(() => {
    const stride = Math.max(1, Math.ceil((activity.length - 1) / 4));
    return activity
      .filter((item, index) => index % stride === 0 || index === activity.length - 1)
      .map((item) => item.date);
  }, [activity]);
  const hasActivity = activity.some((item) => item.count > 0);

  if (query.isLoading) return <Skeleton className="h-[440px]" />;
  if (query.isError) return <ErrorState message={apiError(query.error)} />;
  if (!data) return <ErrorState message="Shop dashboard data is unavailable." />;

  const stats: ShopPageStat[] = [
    { label: "Total Customers", value: data.totalCustomers, icon: Users, tone: "purple", to: "/shop/customers" },
    { label: "Active Offers", value: data.activeOffers, icon: Tag, tone: "purple", to: "/shop/offers" },
    { label: "Total Visits / Transactions", value: data.totalTransactions, icon: Receipt, tone: "pink", to: "/shop/reports" },
    { label: "Rewards Redeemed", value: data.rewardsRedeemed, icon: Gift, tone: "green", to: "/shop/redemptions" },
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
            <option value="month">1 Month</option>
            <option value="3months">3 Months</option>
            <option value="6months">6 Months</option>
            <option value="year">1 Year</option>
            <option value="week">1 Week</option>
            <option value="today">Today</option>
          </select>
        </label>
        <button type="button" onClick={() => setShowShopQr(true)} className="inline-flex h-9 items-center gap-2 rounded-[5px] bg-gradient-to-r from-[#a20bc4] to-[#cf10bf] px-4 text-xs font-semibold text-white shadow-[0_3px_8px_rgba(161,0,190,0.15)] hover:brightness-105">
          <QrCode size={15} /> Shop QR
        </button>
      </section>

      <ShopPageStats stats={stats} label="Shop statistics" className="shop-dashboard-stats" />

      <section className="grid gap-3 xl:grid-cols-12 lg:flex-1 lg:auto-rows-fr">
        <article className="rounded-[5px] border border-[#efdcf3] bg-white p-3 shadow-[0_4px_14px_rgba(120,70,140,0.06)] xl:col-span-5 lg:flex lg:flex-col">
          <div className="mb-2 flex items-center gap-2">
            <span className="grid h-9 w-9 place-items-center rounded-[5px] bg-[#f3e4fb] text-[#a20bc4]"><Users size={19} /></span>
            <div><h2 className="text-sm font-bold text-[#351348]">Customer Activity</h2><p className="text-[10px] text-[#8b7992]">Customers active by day</p></div>
          </div>
          {hasActivity ? (
            <div className="min-h-[190px] min-w-0 w-full flex-1" role="img" aria-label={`Unique active customers by date for ${periodLabels[period].toLowerCase()}`}>
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={activity} margin={{ top: 8, right: 20, bottom: 6, left: 0 }}>
                  <defs>
                    <linearGradient id="shopActivityFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#d848e5" stopOpacity={0.22} />
                      <stop offset="100%" stopColor="#d848e5" stopOpacity={0.02} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid vertical={false} syncWithTicks stroke="#f0e5f3" strokeDasharray="3 4" />
                  <XAxis
                    dataKey="date"
                    ticks={dateTicks}
                    tickFormatter={activityDate}
                    interval={0}
                    tick={{ fill: "#76657e", fontSize: 10 }}
                    tickLine={false}
                    axisLine={{ stroke: "#eadced" }}
                    minTickGap={20}
                    padding={{ left: 10, right: 10 }}
                    height={30}
                  />
                  <YAxis
                    allowDecimals={false}
                    domain={[0, chartScale.max]}
                    ticks={chartScale.ticks}
                    tick={{ fill: "#76657e", fontSize: 10 }}
                    tickLine={false}
                    axisLine={false}
                    width={Math.max(34, String(chartScale.max).length * 8 + 8)}
                  />
                  <Tooltip
                    labelFormatter={(value) => activityDate(String(value))}
                    formatter={(value) => [`${value ?? 0} customer${Number(value) === 1 ? "" : "s"}`, "Active"]}
                    contentStyle={{ border: "1px solid #efdaf4", borderRadius: 6, fontSize: 11, boxShadow: "0 4px 14px rgba(120,70,140,0.12)" }}
                    cursor={{ stroke: "#ce8bdd", strokeDasharray: "3 3" }}
                  />
                  <Area
                    type="monotone"
                    dataKey="count"
                    name="Active customers"
                    stroke="#b41bd1"
                    strokeWidth={2.5}
                    fill="url(#shopActivityFill)"
                    activeDot={{ r: 4, strokeWidth: 2, stroke: "#fff" }}
                    isAnimationActive={false}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          ) : <div className="flex min-h-[190px] flex-1 flex-col items-center justify-center gap-1 text-center text-xs text-[#8b7992]">
            <Activity size={19} className="mb-1 text-[#c18bcf]" />
            <span>No customer visits recorded for {periodLabels[period].toLowerCase()}.</span>
          </div>}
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
              const adjustment = (item.stampsAfter ?? 0) - (item.stampsBefore ?? 0);
              const details = item.kind === "customer_joined" ? "Joined the loyalty programme"
                : item.kind === "stamp_awarded" ? item.stampsEarned ? `${item.stampsEarned} stamp${item.stampsEarned === 1 ? "" : "s"} awarded` : "Visit recorded"
                : item.kind === "reward_redeemed" ? "Reward redeemed"
                : `Stamp adjustment${adjustment ? ` · ${adjustment > 0 ? "+" : ""}${adjustment}` : ""}`;
              const Icon = item.kind === "customer_joined" ? Users : item.kind === "stamp_awarded" || item.kind === "stamp_adjusted" ? Stamp : Gift;
              const iconTone = item.kind === "customer_joined" ? "bg-[#f0e2ff] text-[#a20bd2]" : item.kind === "reward_redeemed" ? "bg-[#ffe3f1] text-[#e3239c]" : "bg-[#fce5f4] text-[#df287e]";
              return <li key={item._id ?? `${item.kind}-${item.createdAt}-${index}`} className="flex items-center gap-2 rounded-[5px] border border-[#f5e8f6] bg-[#fffaff] px-2.5 py-2">
                <span className={`grid h-9 w-9 shrink-0 place-items-center rounded-[5px] ${iconTone}`}><Icon size={17} /></span>
                <span className="min-w-0 flex-1"><strong className="block truncate text-xs font-bold text-[#36164a]">{details}{customerName ? ` · ${customerName}` : ""}</strong><span className="block truncate text-[10px] text-[#88758f]">{offerTitle ? `${offerTitle} · ` : ""}{activityTime(item.createdAt)}</span></span>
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
