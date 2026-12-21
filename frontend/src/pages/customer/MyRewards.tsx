
import { useState } from "react";
import {
  Gift,
  QrCode,
  Clock,
  CheckCircle2,
  X,
  Ticket,
  CupSoda,
  Coffee,
  CakeSlice,
} from "lucide-react";
import CustomerLayout from "../../pages/customer/CustomerLayout";

const rewards = [
  {
    id: "RW-1001",
    shop: "Sweet Treats Bakery",
    reward: "One free pastry",
    expiry: "25 Dec 2026",
    status: "Available",
    icon: CakeSlice,
  },
  {
    id: "RW-1002",
    shop: "Fresh Juice Corner",
    reward: "One free juice",
    expiry: "31 Dec 2026",
    status: "Redeemed",
    icon: CupSoda,
  },
  {
    id: "RW-1003",
    shop: "Daily Brew Cafe",
    reward: "Free coffee upgrade",
    expiry: "20 Dec 2026",
    status: "Expired",
    icon: Coffee,
  },
];

export function MyRewards() {
  const [filter, setFilter] = useState("All");
  const [selectedReward, setSelectedReward] = useState<
    (typeof rewards)[number] | null
  >(null);

  const filtered = rewards.filter(
    (reward) => filter === "All" || reward.status === filter
  );

  return (
    <CustomerLayout>
      <div className="min-h-screen bg-[#fff8fd] p-5 sm:p-8">
        <div className="mx-auto max-w-[1300px]">
          <p className="text-sm font-bold uppercase tracking-widest text-[#a044b0]">
            Your Benefits
          </p>

          <h1 className="mt-2 text-3xl font-bold text-[#32183f]">
            My Rewards
          </h1>

          <p className="mt-2 text-sm text-[#897b8e]">
            Your unlocked rewards, ready to enjoy.
          </p>

          {/* STATISTICS */}
          <div className="mt-7 grid gap-4 sm:grid-cols-3">
            {[
              {
                label: "Total Rewards",
                value: rewards.length,
                icon: Gift,
              },
              {
                label: "Available",
                value: rewards.filter((r) => r.status === "Available").length,
                icon: Ticket,
              },
              {
                label: "Redeemed",
                value: rewards.filter((r) => r.status === "Redeemed").length,
                icon: CheckCircle2,
              },
            ].map((stat) => {
              const Icon = stat.icon;

              return (
                <div
                  key={stat.label}
                  className="flex items-center justify-between rounded-2xl border border-[#f1e1f2] bg-white p-5"
                >
                  <div>
                    <p className="text-sm text-[#897b8e]">{stat.label}</p>
                    <p className="mt-2 text-3xl font-bold">{stat.value}</p>
                  </div>

                  <div className="rounded-xl bg-[#f8eafa] p-3 text-[#963ca5]">
                    <Icon size={23} />
                  </div>
                </div>
              );
            })}
          </div>

          {/* FILTERS */}
          <div className="mt-8 flex flex-wrap gap-2">
            {["All", "Available", "Redeemed", "Expired"].map((item) => (
              <button
                key={item}
                onClick={() => setFilter(item)}
                className={`rounded-full px-5 py-2.5 text-sm font-semibold ${
                  filter === item
                    ? "bg-gradient-to-r from-[#c04db5] to-[#9139b2] text-white"
                    : "border border-[#ead9ed] bg-white text-[#78677f]"
                }`}
              >
                {item}
              </button>
            ))}
          </div>

          {/* REWARD CARDS */}
          <div className="mt-6 grid gap-5 md:grid-cols-2 xl:grid-cols-3">
            {filtered.map((reward) => {
              const Icon = reward.icon;

              return (
                <div
                  key={reward.id}
                  className="rounded-2xl border border-[#f1e1f2] bg-white p-5 shadow-sm"
                >
                  <div className="flex items-start justify-between">
                    <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#f9eafa] text-[#963ca5]">
                      <Icon size={30} strokeWidth={1.8} />
                    </div>

                    <span
                      className={`rounded-full px-3 py-1 text-xs font-bold ${
                        reward.status === "Available"
                          ? "bg-green-50 text-green-700"
                          : reward.status === "Redeemed"
                            ? "bg-purple-50 text-purple-700"
                            : "bg-gray-100 text-gray-500"
                      }`}
                    >
                      {reward.status}
                    </span>
                  </div>

                  <h2 className="mt-5 text-lg font-bold">
                    {reward.reward}
                  </h2>

                  <p className="mt-1 text-sm text-[#897b8e]">
                    {reward.shop}
                  </p>

                  <div className="mt-4 flex items-center gap-2 text-xs text-[#897b8e]">
                    <Clock size={15} />
                    Valid until {reward.expiry}
                  </div>

                  <div className="mt-4 border-t border-[#f1e1f2] pt-4">
                    {reward.status === "Available" ? (
                      <button
                        onClick={() => setSelectedReward(reward)}
                        className="flex w-full items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#c04db5] to-[#9139b2] py-3 text-sm font-bold text-white"
                      >
                        <QrCode size={17} />
                        Redeem Reward
                      </button>
                    ) : (
                      <p className="text-center text-sm font-semibold text-[#897b8e]">
                        {reward.status === "Redeemed"
                          ? "Already redeemed"
                          : "This reward has expired"}
                      </p>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {filtered.length === 0 && (
            <div className="mt-8 rounded-2xl bg-white p-12 text-center text-[#897b8e]">
              No rewards found.
            </div>
          )}
        </div>

        {/* REDEMPTION MODAL */}
        {selectedReward && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#24152d]/65 p-4 backdrop-blur-sm">
            <div className="relative w-full max-w-[390px] rounded-[28px] bg-white p-7 text-center shadow-2xl">
              <button
                onClick={() => setSelectedReward(null)}
                className="absolute right-5 top-5 rounded-full bg-[#f8eafa] p-2 text-[#8735a5]"
                aria-label="Close redemption modal"
              >
                <X size={18} />
              </button>

              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#f8eafa] text-[#963ca5]">
                <Gift size={28} />
              </div>

              <h2 className="mt-4 text-2xl font-bold">
                Redeem Your Reward
              </h2>

              <p className="mt-2 text-sm text-[#897b8e]">
                {selectedReward.shop}
              </p>

              <p className="mt-1 font-bold text-[#8735a5]">
                {selectedReward.reward}
              </p>

              <div className="mx-auto mt-6 flex h-48 w-48 flex-col items-center justify-center rounded-2xl border-2 border-dashed border-[#d9b5e0] bg-[#fff8fd]">
                <QrCode size={105} className="text-[#8735a5]" />

                <span className="mt-2 text-[10px] font-bold text-[#897b8e]">
                  DEMO QR · NOT VALID FOR REDEMPTION
                </span>
              </div>

              <p className="mt-4 text-xs leading-5 text-[#897b8e]">
                Show the redemption QR to the shop staff. Actual secure
                verification will be enabled during backend integration.
              </p>

              <button
                onClick={() => setSelectedReward(null)}
                className="mt-5 w-full rounded-full bg-gradient-to-r from-[#c04db5] to-[#9139b2] py-3 font-bold text-white"
              >
                Close
              </button>
            </div>
          </div>
        )}
      </div>
    </CustomerLayout>
  );
}

export default MyRewards;
