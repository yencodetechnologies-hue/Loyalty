
import { useState } from "react";
import { Link } from "react-router-dom";
import {
  Gift,
  Store,
  CreditCard,
  History,
  ArrowRight,
  Sparkles,
  QrCode,
  Plus,
} from "lucide-react";
import CustomerLayout from "../../pages/customer/CustomerLayout";
import { CustomerQRScanner } from "./CustomerQRScanner";

const loyaltyCards = [
  {
    shop: "Fresh Juice Corner",
    offer: "Buy 5 juices, get 1 free",
    stamps: 3,
    total: 5,
    color: "from-pink-400 to-rose-400",
    icon: "🥤",
  },
  {
    shop: "Sweet Treats Bakery",
    offer: "Buy 6 pastries, get 1 free",
    stamps: 4,
    total: 6,
    color: "from-purple-400 to-violet-400",
    icon: "🧁",
  },
  {
    shop: "Daily Brew Cafe",
    offer: "Buy 8 coffees, get 1 free",
    stamps: 2,
    total: 8,
    color: "from-orange-300 to-amber-400",
    icon: "☕",
  },
];

const shops = [
  {
    name: "Fresh Juice Corner",
    category: "Juice & Beverages",
    offer: "Buy 5, Get 1 Free",
    icon: "🥤",
  },
  {
    name: "Sweet Treats Bakery",
    category: "Bakery",
    offer: "Buy 6, Get 1 Free",
    icon: "🧁",
  },
  {
    name: "Daily Brew Cafe",
    category: "Cafe",
    offer: "Earn double stamps today",
    icon: "☕",
  },
];

export function CustomerDashboard() {
  const [scannerOpen, setScannerOpen] = useState(false);
  const [scannedValue, setScannedValue] = useState("");

  function handleQRScan(value: string) {
    setScannedValue(value);
  }

  return (
    <CustomerLayout>
      <div className="text-[#32183f]">
        {/* WELCOME */}
        <section className="relative overflow-hidden rounded-[28px] bg-gradient-to-r from-[#f8dff3] via-[#f2e2fb] to-[#e9e2ff] p-7 sm:p-10">
          <div className="relative z-10 max-w-[620px]">
            <p className="flex items-center gap-2 text-sm font-semibold text-[#963ca5]">
              <Sparkles size={17} />
              YOUR REWARDS SPACE
            </p>

            <h2 className="mt-4 text-3xl font-bold leading-tight text-[#51245f] sm:text-4xl">
              Hello, Welcome Back!
            </h2>

            <p className="mt-3 max-w-[470px] text-sm leading-6 text-[#765b80] sm:text-base">
              Keep shopping at your favourite places, collect stamps,
              and unlock exciting rewards.
            </p>

            <Link
              to="/customer/explore"
              className="mt-6 inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-[#c04db5] to-[#9139b2] px-6 py-3 text-sm font-bold text-white shadow-md transition hover:-translate-y-0.5"
            >
              Explore Shops
              <ArrowRight size={17} />
            </Link>
          </div>

          <div className="absolute -right-8 -top-12 hidden h-64 w-64 rounded-full border-[35px] border-white/20 sm:block" />
          <div className="absolute bottom-[-70px] right-24 hidden h-48 w-48 rounded-full bg-white/20 sm:block" />
          <Gift className="absolute bottom-8 right-12 hidden text-[#a66bb5]/30 sm:block" size={110} />
        </section>

        {/* STATISTICS */}
        <section className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {[
            {
              label: "Active Loyalty Cards",
              value: "03",
              icon: CreditCard,
              color: "bg-[#f8eafa] text-[#a044b0]",
            },
            {
              label: "Total Stamps Collected",
              value: "09",
              icon: Sparkles,
              color: "bg-[#fce9f0] text-[#dc6c9a]",
            },
            {
              label: "Available Rewards",
              value: "01",
              icon: Gift,
              color: "bg-[#f0eaff] text-[#8960c5]",
            },
            {
              label: "Participating Shops",
              value: "03",
              icon: Store,
              color: "bg-[#fff0e7] text-[#dc9461]",
            },
          ].map((stat) => {
            const Icon = stat.icon;

            return (
              <div
                key={stat.label}
                className="rounded-2xl border border-[#f1e1f2] bg-white p-5 shadow-sm"
              >
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-[#897b8e]">{stat.label}</p>
                    <h3 className="mt-2 text-3xl font-bold">{stat.value}</h3>
                  </div>
                  <div className={`flex h-12 w-12 items-center justify-center rounded-2xl ${stat.color}`}>
                    <Icon size={23} />
                  </div>
                </div>
              </div>
            );
          })}
        </section>

        {/* LOYALTY CARDS */}
        <section className="mt-10">
          <div className="mb-5 flex items-center justify-between">
            <div>
              <h2 className="text-xl font-bold">My Loyalty Cards</h2>
              <p className="mt-1 text-sm text-[#897b8e]">
                Track your progress and unlock rewards.
              </p>
            </div>
            <Link
              to="/customer/loyalty-cards"
              className="hidden items-center gap-1 text-sm font-bold text-[#963ca5] sm:flex"
            >
              View all <ArrowRight size={16} />
            </Link>
          </div>

          <div className="grid gap-5 xl:grid-cols-3">
            {loyaltyCards.map((card) => (
              <div
                key={card.shop}
                className="overflow-hidden rounded-2xl border border-[#f1e1f2] bg-white shadow-sm"
              >
                <div className={`bg-gradient-to-r ${card.color} p-5 text-white`}>
                  <div className="flex items-center justify-between">
                    <span className="text-3xl">{card.icon}</span>
                    <span className="rounded-full bg-white/25 px-3 py-1 text-xs font-semibold">
                      Active
                    </span>
                  </div>
                  <h3 className="mt-5 text-lg font-bold">{card.shop}</h3>
                  <p className="mt-1 text-sm text-white/90">{card.offer}</p>
                </div>

                <div className="p-5">
                  <div className="mb-3 flex items-center justify-between text-sm">
                    <span className="font-semibold">Stamp Progress</span>
                    <span className="font-bold text-[#963ca5]">
                      {card.stamps}/{card.total}
                    </span>
                  </div>

                  <div className="flex gap-2">
                    {Array.from({ length: card.total }).map((_, index) => (
                      <div
                        key={index}
                        className={`flex h-9 flex-1 items-center justify-center rounded-lg ${
                          index < card.stamps
                            ? "bg-[#f2d9f5] text-[#963ca5]"
                            : "border border-dashed border-[#dfcfe3] bg-[#fffaff] text-[#d2c3d7]"
                        }`}
                      >
                        {index < card.stamps ? (
                          <Gift size={17} />
                        ) : (
                          <span className="text-xs">{index + 1}</span>
                        )}
                      </div>
                    ))}
                  </div>

                  <p className="mt-4 text-xs text-[#897b8e]">
                    {card.total - card.stamps} more stamps to unlock your reward.
                  </p>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* EXPLORE SHOPS */}
        <section className="mt-10">
          <div className="mb-5 flex items-center justify-between">
            <div>
              <h2 className="text-xl font-bold">Explore Shops & Offers</h2>
              <p className="mt-1 text-sm text-[#897b8e]">
                Discover rewards waiting for you.
              </p>
            </div>
            <Link
              to="/customer/explore"
              className="hidden items-center gap-1 text-sm font-bold text-[#963ca5] sm:flex"
            >
              Explore all <ArrowRight size={16} />
            </Link>
          </div>

          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {shops.map((shop) => (
              <div
                key={shop.name}
                className="rounded-2xl border border-[#f1e1f2] bg-white p-5 shadow-sm transition hover:-translate-y-1 hover:shadow-md"
              >
                <div className="flex items-center gap-4">
                  <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#f9eafa] text-3xl">
                    {shop.icon}
                  </div>
                  <div>
                    <h3 className="font-bold">{shop.name}</h3>
                    <p className="mt-1 text-xs text-[#897b8e]">{shop.category}</p>
                  </div>
                </div>

                <div className="mt-5 rounded-xl bg-[#fff5fb] p-3">
                  <p className="text-xs font-semibold text-[#963ca5]">
                    CURRENT OFFER
                  </p>
                  <p className="mt-1 text-sm font-bold">{shop.offer}</p>
                </div>

                <button
                  onClick={() => setScannerOpen(true)}
                  className="mt-4 flex w-full items-center justify-center gap-2 rounded-full border border-[#e7cce9] py-2.5 text-sm font-bold text-[#8735a5] transition hover:bg-[#faf0fb]"
                >
                  <QrCode size={17} />
                  Scan Shop QR
                </button>
              </div>
            ))}
          </div>
        </section>

        {/* RECENT ACTIVITY */}
        <section className="mb-10 mt-10 rounded-2xl border border-[#f1e1f2] bg-white p-6 shadow-sm">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-bold">Recent Activity</h2>
            <Link
              to="/customer/history"
              className="text-sm font-bold text-[#963ca5]"
            >
              View history
            </Link>
          </div>

          <div className="mt-5 space-y-5">
            {[
              {
                title: "Stamp collected",
                shop: "Fresh Juice Corner",
                time: "Today",
                icon: "🥤",
              },
              {
                title: "Stamp collected",
                shop: "Sweet Treats Bakery",
                time: "Yesterday",
                icon: "🧁",
              },
              {
                title: "Reward unlocked",
                shop: "Sweet Treats Bakery",
                time: "2 days ago",
                icon: "🎁",
              },
            ].map((activity, index) => (
              <div
                key={index}
                className="flex items-center justify-between gap-3"
              >
                <div className="flex items-center gap-3">
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#f9eafa] text-xl">
                    {activity.icon}
                  </div>
                  <div>
                    <p className="text-sm font-bold">{activity.title}</p>
                    <p className="mt-1 text-xs text-[#897b8e]">{activity.shop}</p>
                  </div>
                </div>
                <span className="whitespace-nowrap text-xs text-[#a99baa]">
                  {activity.time}
                </span>
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* FLOATING QR SCANNER BUTTON */}
      <button
        onClick={() => setScannerOpen(true)}
        aria-label="Open QR scanner"
        className="fixed bottom-7 right-7 z-40 flex h-16 w-16 items-center justify-center rounded-full bg-gradient-to-br from-[#c04db5] to-[#9139b2] text-white shadow-[0_8px_25px_rgba(151,55,174,0.35)] transition hover:-translate-y-1 hover:scale-105"
      >
        <Plus size={32} />
      </button>

      {/* QR SCANNER MODAL */}
      <CustomerQRScanner
        isOpen={scannerOpen}
        onClose={() => setScannerOpen(false)}
        onScan={handleQRScan}
      />

      {scannedValue && (
        <div className="fixed bottom-28 right-7 z-40 max-w-[280px] rounded-xl border border-[#e8d5eb] bg-white p-4 text-sm shadow-lg">
          <p className="font-bold text-[#8735a5]">QR detected</p>
          <p className="mt-1 break-all text-xs text-[#78677f]">
            {scannedValue}
          </p>
          <p className="mt-2 text-xs text-[#a99baa]">
            Shop verification will be connected later.
          </p>
        </div>
      )}
    </CustomerLayout>
  );
}

export default CustomerDashboard;
