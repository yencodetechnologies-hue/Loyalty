
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  Store,
  Users,
  Receipt,
  Gift,
  Ticket,
  Clock,
  ChartColumnIncreasing,
} from "lucide-react";

import adminHero from "../../assets/adminhero.png";
import { api, apiError } from "../../services/api";
import {
  Card,
  ErrorState,
  Select,
  Skeleton,
} from "../../components/ui";

export function AdminDashboard() {
  const [period, setPeriod] = useState("This Month");

  const query = useQuery({
    queryKey: ["admin-dashboard", period],
    queryFn: async () =>
      (await api.get("/admin/dashboard", { params: { period } })).data.data,
  });

  if (query.isLoading) return <Skeleton className="h-48" />;
  if (query.isError) return <ErrorState message={apiError(query.error)} />;

  const data = query.data;

  const chart = [
    { name: "Shops", value: data.chart?.shops ?? 0 },
    { name: "Customers", value: data.chart?.customers ?? 0 },
    { name: "Transactions", value: data.chart?.transactions ?? 0 },
    { name: "Redeemed", value: data.chart?.rewardsRedeemed ?? 0 },
    { name: "Offers", value: data.chart?.activeOffers ?? 0 },
  ];

  const stats = [
    { label: "Shops", value: data.shops, icon: <Store size={17} />, tone: "pink" },
    { label: "Customers", value: data.customers, icon: <Users size={17} />, tone: "purple" },
    { label: "Transactions", value: data.transactions, icon: <Receipt size={17} />, tone: "teal" },
    { label: "Rewards redeemed", value: data.rewardsRedeemed, icon: <Gift size={17} />, tone: "amber" },
    { label: "Active offers", value: data.activeOffers, icon: <Ticket size={17} />, tone: "purple" },
    { label: "Pending shops", value: data.pendingShops, icon: <Clock size={17} />, tone: "pink" },
  ];

  const iconTone: Record<string, string> = {
    pink: "bg-[#f9e3f2] text-[#c21b8b]",
    purple: "bg-[#f0e1fa] text-[#9415c2]",
    teal: "bg-[#def4ee] text-[#15977e]",
    amber: "bg-[#fff1d9] text-[#c47a0c]",
  };

  return (
    <div className="space-y-3 pb-2">

      {/* HERO */}
      <section className="relative isolate flex min-h-[100px] items-center overflow-hidden rounded-[14px] border border-[#f8e1fa] bg-gradient-to-r from-[#fff0fb] via-[#fce9fb] to-[#f8e7ff] px-4 py-3 shadow-sm sm:min-h-[112px]">

        <div className="relative z-10 max-w-[65%]">
          <p className="mb-1 text-[8px] font-extrabold uppercase tracking-[0.13em] text-[#d31c91]">
            Loyalty Rewards
          </p>

          <h1 className="text-lg font-extrabold leading-tight tracking-tight text-[#291047] sm:text-xl">
            Platform overview
          </h1>

          <p className="mt-1 text-[10px] leading-relaxed text-[#514267] sm:text-[11px]">
            Shops, customers, and loyalty activity across the network.
          </p>
        </div>

        <img
          src={adminHero}
          alt="Loyalty Rewards shop illustration"
          className="pointer-events-none absolute bottom-0 right-2 z-0 h-[85px] w-[36%] object-contain object-bottom sm:right-4 sm:h-[100px]"
        />
      </section>

      {/* STATISTICS */}
      <section className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 xl:grid-cols-6">

        {stats.map((item) => (
          <div
            key={item.label}
            className="flex min-h-[92px] flex-col rounded-[13px] border border-white bg-white/90 p-3 shadow-sm transition hover:-translate-y-0.5"
          >
            <div
              className={`mb-2 flex h-8 w-8 items-center justify-center rounded-[10px] ${iconTone[item.tone]}`}
            >
              {item.icon}
            </div>

            <p className="text-[10px] font-medium leading-4 text-[#514267]">
              {item.label}
            </p>

            <p className="mt-0.5 text-xl font-extrabold leading-tight text-[#291047]">
              {item.value ?? 0}
            </p>
          </div>
        ))}

      </section>

      {/* NETWORK ACTIVITY */}
      <Card className="!rounded-[14px] !border !border-white !bg-white/90 !p-3.5 shadow-sm sm:!p-4">

        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">

          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[10px] bg-[#f1defa] text-[#a51cc2]">
              <ChartColumnIncreasing size={18} />
            </div>

            <div>
              <h2 className="text-sm font-extrabold text-[#291047]">
                Network activity
              </h2>

              <p className="mt-0.5 text-[9px] text-[#6b5b7e] sm:text-[10px]">
                Activity during the selected period across the network.
              </p>
            </div>
          </div>

          <Select
            aria-label="Chart period"
            value={period}
            onChange={(event) => setPeriod(event.target.value)}
            className="!h-10 !w-[125px] !min-w-[125px] !rounded-lg !border-[#e8c8f1] !bg-[#fff7ff] !px-3 !py-0 !text-xs !font-semibold !leading-normal !text-[#35124f] [&>option]:text-[#35124f]"
          >
            <option value="This Month">This Month</option>
            <option value="This Week">This Week</option>
            <option value="This Year">This Year</option>
          </Select>
        </div>

        <div className="h-[190px] w-full sm:h-[215px]">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={chart}
              margin={{ top: 5, right: 5, left: -10, bottom: 0 }}
              barCategoryGap="25%"
            >
              <defs>
                <linearGradient
                  id="adminBarGradient"
                  x1="0"
                  y1="0"
                  x2="0"
                  y2="1"
                >
                  <stop offset="0%" stopColor="#d946c5" />
                  <stop offset="100%" stopColor="#8616b5" />
                </linearGradient>
              </defs>

              <CartesianGrid
                strokeDasharray="3 3"
                stroke="#eadced"
                vertical={false}
              />

              <XAxis
                dataKey="name"
                tick={{ fill: "#49365e", fontSize: 9 }}
                axisLine={{ stroke: "#eadced" }}
                tickLine={false}
                dy={6}
              />

              <YAxis
                allowDecimals={false}
                tick={{ fill: "#49365e", fontSize: 9 }}
                axisLine={false}
                tickLine={false}
                width={24}
              />

              <Tooltip
                cursor={{ fill: "rgba(192, 80, 190, 0.06)" }}
                contentStyle={{
                  borderRadius: 9,
                  border: "1px solid #f0d8f1",
                  boxShadow: "0 5px 15px rgba(70,30,90,.08)",
                  fontSize: 10,
                }}
              />

              <Bar
                dataKey="value"
                fill="url(#adminBarGradient)"
                radius={[6, 6, 0, 0]}
                maxBarSize={65}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </Card>

    </div>
  );
}
