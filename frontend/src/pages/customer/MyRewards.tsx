
import { useCallback, useEffect, useMemo, useState } from "react";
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
  Sparkles,
  LoaderCircle,
  RefreshCw,
  Store,
} from "lucide-react";
import CustomerLayout from "../../pages/customer/CustomerLayout";
import { api, apiError } from "../../services/api";

type PopulatedShop = {
  _id?: string;
  name?: string;
};

type PopulatedOffer = {
  _id?: string;
  title?: string;
};

type Reward = {
  _id: string;
  title: string;
  description?: string;
  quantity?: number;
  status: "available" | "redeemed" | "expired";
  shopId?: PopulatedShop | string;
  offerId?: PopulatedOffer | string;
  unlockedAt?: string;
  expiresAt?: string;
  redeemedAt?: string;
};

type RewardFilter = "All" | "Available" | "Redeemed" | "Expired";

const getShopName = (shop: Reward["shopId"]) => {
  if (shop && typeof shop === "object") {
    return shop.name || "Participating shop";
  }

  return "Participating shop";
};

const getOfferName = (offer: Reward["offerId"]) => {
  if (offer && typeof offer === "object") {
    return offer.title || "";
  }

  return "";
};

const getRewardStatus = (reward: Reward): RewardFilter => {
  if (reward.status === "redeemed") {
    return "Redeemed";
  }

  if (
    reward.status === "expired" ||
    (reward.expiresAt &&
      new Date(reward.expiresAt).getTime() < Date.now())
  ) {
    return "Expired";
  }

  return "Available";
};

const formatDate = (value?: string) => {
  if (!value) return "No expiry date";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "Date unavailable";
  }

  return date.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

const getRewardIcon = (title: string) => {
  const value = title.toLowerCase();

  if (
    value.includes("juice") ||
    value.includes("drink") ||
    value.includes("smoothie")
  ) {
    return CupSoda;
  }

  if (value.includes("coffee") || value.includes("tea")) {
    return Coffee;
  }

  if (
    value.includes("cake") ||
    value.includes("pastry") ||
    value.includes("bakery")
  ) {
    return CakeSlice;
  }

  return Gift;
};

export function MyRewards() {
  const [rewards, setRewards] = useState<Reward[]>([]);
  const [filter, setFilter] = useState<RewardFilter>("All");
  const [selectedReward, setSelectedReward] =
    useState<Reward | null>(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchRewards = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const response = await api.get("/loyalty/my-rewards");

      const result = response.data.data;

      setRewards(Array.isArray(result) ? result : []);
    } catch (err) {
      setError(apiError(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchRewards();
  }, [fetchRewards]);

  const filtered = useMemo(() => {
    return rewards.filter(
      (reward) =>
        filter === "All" || getRewardStatus(reward) === filter
    );
  }, [rewards, filter]);

  const availableCount = rewards.filter(
    (reward) => getRewardStatus(reward) === "Available"
  ).length;

  const redeemedCount = rewards.filter(
    (reward) => getRewardStatus(reward) === "Redeemed"
  ).length;

  const stats = [
    {
      label: "Total Rewards",
      value: rewards.length,
      icon: Gift,
    },
    {
      label: "Available",
      value: availableCount,
      icon: Ticket,
    },
    {
      label: "Redeemed",
      value: redeemedCount,
      icon: CheckCircle2,
    },
  ];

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
            {stats.map((stat) => {
              const Icon = stat.icon;

              return (
                <div
                  key={stat.label}
                  className="flex items-center justify-between rounded-2xl border border-[#f1e1f2] bg-white p-5"
                >
                  <div>
                    <p className="text-sm text-[#897b8e]">
                      {stat.label}
                    </p>

                    <p className="mt-2 text-3xl font-bold text-[#32183f]">
                      {loading ? "—" : stat.value}
                    </p>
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
            {(
              ["All", "Available", "Redeemed", "Expired"] as RewardFilter[]
            ).map((item) => (
              <button
                key={item}
                onClick={() => setFilter(item)}
                className={`rounded-full px-5 py-2.5 text-sm font-semibold transition ${
                  filter === item
                    ? "bg-gradient-to-r from-[#c04db5] to-[#9139b2] text-white"
                    : "border border-[#ead9ed] bg-white text-[#78677f] hover:border-[#bd75c9]"
                }`}
              >
                {item}
              </button>
            ))}
          </div>

          {/* LOADING */}
          {loading && (
            <div className="mt-8 flex items-center justify-center gap-3 rounded-2xl border border-[#f1e1f2] bg-white p-12 text-sm text-[#897b8e]">
              <LoaderCircle
                size={21}
                className="animate-spin text-[#963ca5]"
              />
              Loading your rewards...
            </div>
          )}

          {/* ERROR */}
          {!loading && error && (
            <div className="mt-8 rounded-2xl border border-red-100 bg-white p-10 text-center">
              <p className="text-sm text-red-600">{error}</p>

              <button
                onClick={() => void fetchRewards()}
                className="mt-4 inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-[#c04db5] to-[#9139b2] px-5 py-2.5 text-sm font-semibold text-white"
              >
                <RefreshCw size={15} />
                Try again
              </button>
            </div>
          )}

          {/* REWARD CARDS */}
          {!loading && !error && (
            <>
              <div className="mt-6 grid gap-5 md:grid-cols-2 xl:grid-cols-3">
                {filtered.map((reward) => {
                  const status = getRewardStatus(reward);
                  const Icon = getRewardIcon(reward.title);

                  return (
                    <div
                      key={reward._id}
                      className="rounded-2xl border border-[#f1e1f2] bg-white p-5 shadow-sm transition hover:-translate-y-1 hover:shadow-md"
                    >
                      <div className="flex items-start justify-between">
                        <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#f9eafa] text-[#963ca5]">
                          <Icon size={30} strokeWidth={1.8} />
                        </div>

                        <span
                          className={`rounded-full px-3 py-1 text-xs font-bold ${
                            status === "Available"
                              ? "bg-green-50 text-green-700"
                              : status === "Redeemed"
                                ? "bg-purple-50 text-purple-700"
                                : "bg-gray-100 text-gray-500"
                          }`}
                        >
                          {status}
                        </span>
                      </div>

                      <h2 className="mt-5 text-lg font-bold text-[#32183f]">
                        {reward.title}
                      </h2>

                      <p className="mt-1 text-sm text-[#897b8e]">
                        {getShopName(reward.shopId)}
                      </p>

                      {getOfferName(reward.offerId) && (
                        <p className="mt-1 text-xs text-[#a99baa]">
                          {getOfferName(reward.offerId)}
                        </p>
                      )}

                      {reward.quantity && reward.quantity > 1 && (
                        <p className="mt-2 text-xs font-semibold text-[#8735a5]">
                          Quantity: {reward.quantity}
                        </p>
                      )}

                      <div className="mt-4 flex items-center gap-2 text-xs text-[#897b8e]">
                        <Clock size={15} />
                        {status === "Redeemed"
                          ? `Redeemed on ${formatDate(reward.redeemedAt)}`
                          : `Valid until ${formatDate(reward.expiresAt)}`}
                      </div>

                      <div className="mt-4 border-t border-[#f1e1f2] pt-4">
                        {status === "Available" ? (
                          <button
                            onClick={() => setSelectedReward(reward)}
                            className="flex w-full items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#c04db5] to-[#9139b2] py-3 text-sm font-bold text-white transition hover:opacity-90"
                          >
                            <QrCode size={17} />
                            How to Redeem
                          </button>
                        ) : (
                          <p className="text-center text-sm font-semibold text-[#897b8e]">
                            {status === "Redeemed"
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
                <div className="mt-8 rounded-2xl border border-[#f1e1f2] bg-white p-12 text-center">
                  <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#f8eafa] text-[#963ca5]">
                    <Gift size={27} />
                  </div>

                  <h3 className="mt-4 font-bold text-[#32183f]">
                    No {filter === "All" ? "" : filter.toLowerCase() + " "}
                    rewards found
                  </h3>

                  <p className="mt-2 text-sm text-[#897b8e]">
                    Your rewards will appear here when you unlock them.
                  </p>
                </div>
              )}
            </>
          )}
        </div>

        {/* REDEMPTION INFORMATION MODAL */}
        {selectedReward && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#24152d]/65 p-4 backdrop-blur-sm">
            <div className="relative w-full max-w-[390px] rounded-[28px] bg-white p-7 text-center shadow-2xl">
              <button
                onClick={() => setSelectedReward(null)}
                className="absolute right-5 top-5 rounded-full bg-[#f8eafa] p-2 text-[#8735a5]"
                aria-label="Close modal"
              >
                <X size={18} />
              </button>

              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#f8eafa] text-[#963ca5]">
                <Gift size={28} />
              </div>

              <h2 className="mt-4 text-2xl font-bold text-[#32183f]">
                Your Reward
              </h2>

              <p className="mt-2 text-sm text-[#897b8e]">
                {getShopName(selectedReward.shopId)}
              </p>

              <p className="mt-1 font-bold text-[#8735a5]">
                {selectedReward.title}
              </p>

              <div className="mx-auto mt-6 flex h-40 w-40 flex-col items-center justify-center rounded-2xl border-2 border-dashed border-[#d9b5e0] bg-[#fff8fd] text-[#963ca5]">
                <Store size={43} />

                <span className="mt-3 text-xs font-bold">
                  REWARD AVAILABLE
                </span>
              </div>

              <div className="mt-5 rounded-xl bg-[#fff8fd] p-4 text-left">
                <p className="flex items-center gap-2 text-sm font-bold text-[#8735a5]">
                  <Sparkles size={16} />
                  How to redeem
                </p>

                <p className="mt-2 text-xs leading-6 text-[#897b8e]">
                  Visit {getShopName(selectedReward.shopId)} and show your
                  customer QR code to the shop staff. They will scan your
                  QR code, select this reward and complete the redemption.
                </p>
              </div>

              <p className="mt-4 text-xs text-[#897b8e]">
                Valid until {formatDate(selectedReward.expiresAt)}
              </p>

              <button
                onClick={() => setSelectedReward(null)}
                className="mt-5 w-full rounded-full bg-gradient-to-r from-[#c04db5] to-[#9139b2] py-3 font-bold text-white"
              >
                Got it
              </button>
            </div>
          </div>
        )}
      </div>
    </CustomerLayout>
  );
}

export default MyRewards;
