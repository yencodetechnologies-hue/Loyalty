
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";

import {
  CreditCard,
  Gift,
  Stamp,
  Store,
  Ticket,
  Users,
} from "lucide-react";

import { api, apiError } from "../../services/api";
import { ShopQrPoster } from "./ShopQrPoster";
import {
  Button,
  ErrorState,
  PageHeader,
  Skeleton,
} from "../../components/ui";

export function ShopDashboard() {
  const [showShopQr, setShowShopQr] = useState(false);
  const query = useQuery({
    queryKey: ["shop-dashboard"],
    queryFn: async () =>
      (await api.get("/shop/dashboard")).data.data,
  });

  if (query.isLoading) {
    return <Skeleton className="h-48" />;
  }

  if (query.isError) {
    return <ErrorState message={apiError(query.error)} />;
  }

  const data = query.data;
  const stats = [
    {
      label: "Total Customers",
      value: data.totalCustomers,
      icon: Users,
      color: "bg-purple-100 text-purple-700",
    },
    {
      label: "Today's Customers",
      value: data.todayCustomers,
      icon: Store,
      color: "bg-pink-100 text-pink-700",
    },
    {
      label: "Loyalty Cards",
      value: data.totalLoyaltyCards,
      icon: CreditCard,
      color: "bg-violet-100 text-violet-700",
    },
    {
      label: "Active Offers",
      value: data.activeOffers,
      icon: Ticket,
      color: "bg-fuchsia-100 text-fuchsia-700",
    },
    {
      label: "Stamps Awarded",
      value: data.stampsAwarded,
      icon: Stamp,
      color: "bg-rose-100 text-rose-700",
    },
    {
      label: "Rewards Available",
      value: data.rewardsAvailable,
      icon: Gift,
      color: "bg-purple-100 text-purple-700",
    },
    {
      label: "Rewards Redeemed",
      value: data.rewardsRedeemed,
      icon: Gift,
      color: "bg-pink-100 text-pink-700",
    },
  ];

  return (
    <div className="space-y-7 text-[#392044]">

      <PageHeader
        title="Shop Overview"
        subtitle="Here's what's happening with your shop and loyalty programme. Keep your customers coming back for more."
        action={(
          <Button onClick={() => setShowShopQr(true)} className="!bg-gradient-to-r !from-purple-600 !to-fuchsia-600 !text-white hover:!from-purple-700 hover:!to-fuchsia-700 shadow-md shadow-purple-200">
            <Store size={17} />
            Scan Shop QR
          </Button>
        )}
      />

      {/* STATISTICS HEADING */}
      <div>
        <h2 className="text-xl font-bold text-[#392044]">
          Your Shop at a Glance
        </h2>

        <p className="mt-1 text-sm text-[#927d99]">
          Key numbers from your loyalty programme.
        </p>
      </div>

      {/* COMPACT STATISTIC CARDS */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {stats.map((stat) => {
          const Icon = stat.icon;

          return (
            <div
              key={stat.label}
              className="group flex min-h-[100px] items-center gap-4 rounded-xl border border-[#f0e1f3] bg-white px-4 py-3 shadow-[0_4px_18px_rgba(120,70,140,0.05)] transition duration-300 hover:-translate-y-0.5 hover:shadow-[0_8px_20px_rgba(120,70,140,0.10)]"
            >
              <div
                className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${stat.color}`}
              >
                <Icon size={21} />
              </div>

              <div className="min-w-0">
                <p className="text-2xl font-extrabold leading-tight text-[#392044]">
                  {stat.value ?? 0}
                </p>

                <p className="mt-1 text-sm font-medium text-[#927d99]">
                  {stat.label}
                </p>
              </div>
            </div>
          );
        })}
      </div>

      {showShopQr && <ShopQrPoster onClose={() => setShowShopQr(false)} />}
    </div>
  );
}
