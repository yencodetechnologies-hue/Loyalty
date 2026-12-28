
import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import shopHero from "../../assets/shopadmin-hero.png";

import {
  CreditCard,
  Gift,
  QrCode,
  Stamp,
  Store,
  Ticket,
  Users,
} from "lucide-react";

import { api, apiError } from "../../services/api";
import { QRCodeImage } from "../../components/QRCodeImage";
import {
  Button,
  ErrorState,
  Skeleton,
} from "../../components/ui";

export function ShopDashboard() {
  const query = useQuery({
    queryKey: ["shop-dashboard"],
    queryFn: async () =>
      (await api.get("/shop/dashboard")).data.data,
  });
  const profileQuery = useQuery({
    queryKey: ["shop-profile"],
    queryFn: async () => (await api.get("/shop/profile")).data.data,
  });

  if (query.isLoading) {
    return <Skeleton className="h-48" />;
  }

  if (query.isError) {
    return <ErrorState message={apiError(query.error)} />;
  }

  const data = query.data;
  const shopId = profileQuery.data?._id;
  const shopQrValue = shopId
    ? `${window.location.origin}/customer/explore?shopId=${encodeURIComponent(shopId)}`
    : "";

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

      {/* WELCOME SECTION */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-[#f4dcfa] via-[#f9e8f8] to-[#fce9f1] p-6 sm:p-8">

        <div className="relative z-10 max-w-xl sm:max-w-[58%]">
          <span className="inline-flex rounded-full bg-white/70 px-4 py-1.5 text-xs font-bold uppercase tracking-wider text-[#9852a9]">
            Shop Overview
          </span>

          <h1 className="mt-4 text-2xl font-extrabold tracking-tight text-[#392044] sm:text-3xl">
            Welcome to your dashboard!
          </h1>

          <p className="mt-2 max-w-md text-sm leading-6 text-[#795d83]">
            Here's what's happening with your shop and loyalty
            programme. Keep your customers coming back for more.
          </p>

          <Link to="/shop/scan">
            <Button className="mt-5 !bg-gradient-to-r !from-purple-600 !to-fuchsia-600 !text-white hover:!from-purple-700 hover:!to-fuchsia-700 shadow-md shadow-purple-200">
              <QrCode size={17} />
              Scan Customer QR
            </Button>
          </Link>
        </div>

        {/* DECORATIVE BACKGROUND EFFECTS */}
        <div className="pointer-events-none absolute -right-10 -top-16 h-64 w-64 rounded-full bg-white/30 blur-2xl" />

        <div className="pointer-events-none absolute -bottom-24 right-24 h-56 w-56 rounded-full bg-[#d9b2e8]/30 blur-2xl" />

        {/* SHOP ILLUSTRATION */}
        <div className="pointer-events-none absolute right-3 top-1/2 hidden -translate-y-1/2 sm:block">
          <img
            src={shopHero}
            alt="Pastel shop with loyalty rewards"
            className="h-56 w-56 object-contain lg:h-72 lg:w-72"
          />
        </div>
      </div>

      <section className="flex flex-col items-center gap-5 rounded-2xl border border-[#f0e1f3] bg-white p-5 shadow-[0_4px_18px_rgba(120,70,140,0.05)] sm:flex-row sm:p-6">
        <div className="flex h-[188px] w-[188px] shrink-0 items-center justify-center rounded-2xl border border-[#ead9ed] bg-white p-2">
          {shopQrValue ? (
            <QRCodeImage value={shopQrValue} size={168} alt="QR code for this shop's offers" className="h-[168px] w-[168px]" />
          ) : (
            <div className="h-[168px] w-[168px] animate-pulse rounded-xl bg-purple-100" />
          )}
        </div>
        <div className="max-w-xl text-center sm:text-left">
          <p className="text-xs font-bold uppercase tracking-widest text-[#a044b0]">Your shop QR</p>
          <h2 className="mt-2 text-xl font-extrabold text-[#392044]">Let customers find your offers</h2>
          <p className="mt-2 text-sm leading-6 text-[#795d83]">
            Display this QR at your counter. Customers can scan it to open your shop and view current offers.
          </p>
          {profileQuery.data?.shopCode && <p className="mt-3 text-sm font-semibold text-[#8735a5]">Shop code: <span className="font-mono text-lg tracking-[0.2em]">{profileQuery.data.shopCode}</span></p>}
          {profileQuery.isError && (
            <p className="mt-2 text-xs text-red-600">Could not load your shop QR. Refresh the page to try again.</p>
          )}
        </div>
      </section>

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

    </div>
  );
}
