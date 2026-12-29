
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
import { ShopPageHero } from "../../components/ShopPageHero";
import { ShopPageStats } from "../../components/ShopPageStats";
import rewardsHero from "../../assets/adminrewards.png";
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
      <div className="min-h-screen bg-[#fff8fd]">
        <div className="mx-auto w-full max-w-[1400px]">
          <ShopPageHero title="My Rewards" description="Your unlocked rewards, ready to enjoy." image={rewardsHero} imageAlt="Gift and loyalty rewards" />

          {/* STATISTICS */}
          <div className="mt-3"><ShopPageStats label="My rewards" stats={stats.map((stat, index) => ({ ...stat, value: loading ? "..." : stat.value, tone: index === 1 ? "pink" as const : index === 2 ? "green" as const : "purple" as const }))} /></div>
          {/* FILTERS */}
          <div className="mt-2.5 flex flex-wrap gap-2">
            {(
              ["All", "Available", "Redeemed", "Expired"] as RewardFilter[]
            ).map((item) => (
              <button
                key={item}
                onClick={() => setFilter(item)}
                className={`inline-flex min-h-8 items-center gap-1.5 rounded-[7px] border px-3 py-1.5 text-[11px] font-semibold transition ${
                  filter === item
                    ? "border-[#a519b3] bg-gradient-to-r from-[#a519b3] to-[#85009a] text-white"
                    : "border-[#ead9ed] bg-white text-[#78677f] hover:border-[#bd75c9]"
                }`}
              >
                {item === "Available" && <Ticket size={13} />}
                {item === "Redeemed" && <CheckCircle2 size={13} />}
                {item === "Expired" && <Clock size={13} />}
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
              <div className="mt-3 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                {filtered.map((reward) => {
                  const status = getRewardStatus(reward);
                  const Icon = getRewardIcon(reward.title);

                  return (
                    <div key={reward._id} className="overflow-hidden rounded-[10px] border border-[#f0d8f4] bg-white shadow-[0_3px_10px_rgba(120,70,140,.07)] transition hover:-translate-y-0.5 hover:shadow-md">
                      <div className="relative flex min-h-[94px] items-start gap-2 overflow-hidden bg-gradient-to-r from-[#fbe9fb] via-[#fff2fa] to-[#f5e2ff] px-3 py-3">
                        <div className="relative z-[1] flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] bg-[#fbdcf2] text-[#e5239e]"><Icon size={21} strokeWidth={2} /></div>
                        <div className="relative z-[1] min-w-0 pt-0.5"><h2 className="truncate text-sm font-extrabold text-[#321044]">{reward.title}</h2><p className="text-[10px] font-semibold text-[#654d78]">{getShopName(reward.shopId)}</p>{getOfferName(reward.offerId) && <p className="truncate text-[10px] text-[#654d78]">{getOfferName(reward.offerId)}</p>}{reward.quantity && reward.quantity > 1 && <p className="text-[9px] font-semibold text-[#8735a5]">Quantity: {reward.quantity}</p>}</div>
                        <span className={`relative z-[1] ml-auto inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-1 text-[9px] font-extrabold ${status === "Available" ? "bg-white text-[#228a4d]" : status === "Redeemed" ? "bg-[#efd8fb] text-[#8030a0]" : "bg-white text-[#77717b]"}`}><span className={`h-1.5 w-1.5 rounded-full ${status === "Available" ? "bg-[#31be67]" : status === "Redeemed" ? "bg-[#a342c1]" : "bg-[#999]"}`} />{status}</span>
                        <Gift className="absolute bottom-0 right-3 text-[#df66ae]/60" size={56} strokeWidth={1.6} />
                      </div>

                      <div className="px-3 py-2">
                        <div className="flex items-center gap-1.5 border-b border-[#f3e8f5] pb-2 text-[10px] text-[#655574]"><Clock size={12} />{status === "Redeemed" ? `Redeemed on ${formatDate(reward.redeemedAt)}` : `Valid until ${formatDate(reward.expiresAt)}`}</div>
                        {status === "Available" && reward.description && <p className="mt-1.5 line-clamp-1 text-[10px] text-[#897b8e]">{reward.description}</p>}
                        {status === "Available" ? (
                          <button
                            onClick={() => setSelectedReward(reward)}
                            className="mt-1.5 flex w-full items-center justify-center gap-2 rounded-[7px] bg-gradient-to-r from-[#a519b3] to-[#85009a] py-1.5 text-[11px] font-bold text-white transition hover:opacity-90"
                          >
                            <QrCode size={14} />How to Redeem
                          </button>
                        ) : (
                          <p className="mt-1.5 flex items-center justify-center gap-1 rounded-[7px] bg-[#f1e9f8] py-1.5 text-[10px] font-bold text-[#79628b]">
                            <CheckCircle2 size={12} />{status === "Redeemed" ? "Already redeemed" : "This reward has expired"}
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
