import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  ArrowRight,
  CakeSlice,
  Check,
  CheckCircle2,
  Clock,
  Coffee,
  CreditCard,
  Gift,
  GlassWater,
  LoaderCircle,
  Plus,
  QrCode,
  Sparkles,
  Store,
  Users,
} from "lucide-react";
import CustomerLayout from "../../pages/customer/CustomerLayout";
import { OfferExpiryCountdown } from "../../components/OfferExpiryCountdown";
import { CustomerQRScanner } from "./CustomerQRScanner";
import { api, apiError } from "../../services/api";

type ShopSummary = {
  _id?: string;
  name?: string;
  category?: string;
  city?: string;
};

type DashboardCard = {
  id: string;
  shopName: string;
  offerTitle: string;
  current: number;
  required: number;
  status: string;
  expiryDate: string;
};

type DashboardOffer = {
  _id: string;
  title: string;
  description?: string;
  rewardDescription?: string;
  startDate?: string;
  expiryDate?: string;
  status?: string;
  shopId?: ShopSummary | string;
};

type DashboardActivity = {
  _id: string;
  type: string;
  status?: string;
  stampsEarned?: number;
  createdAt: string;
  shopId?: ShopSummary | string;
  offerId?: { title?: string } | string;
};

type CustomerHome = {
  greetingName: string;
  totalPoints: number;
  loyaltyCards: DashboardCard[];
  availableRewards: number;
  participatingShops: number;
  activeOffers: DashboardOffer[];
  recentActivity: DashboardActivity[];
};

const getShopName = (shop: ShopSummary | string | undefined) =>
  typeof shop === "object" && shop?.name ? shop.name : "Loyalty Rewards";

const getShopIcon = (name: string) => {
  const value = name.toLowerCase();
  if (value.includes("juice") || value.includes("drink")) return GlassWater;
  if (value.includes("bakery") || value.includes("cake")) return CakeSlice;
  if (value.includes("cafe") || value.includes("café") || value.includes("coffee")) return Coffee;
  return Store;
};

const getCardColors = (name: string) => {
  const value = name.toLowerCase();
  if (value.includes("bakery") || value.includes("cake")) {
    return { gradient: "from-purple-400 to-violet-500", progress: "bg-purple-600" };
  }
  if (value.includes("cafe") || value.includes("café") || value.includes("coffee")) {
    return { gradient: "from-amber-400 to-orange-500", progress: "bg-orange-500" };
  }
  return { gradient: "from-pink-400 to-rose-500", progress: "bg-pink-500" };
};

const formatDate = (value?: string) => {
  if (!value) return "No expiry date";
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? "No expiry date"
    : date.toLocaleString("en-IN", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });
};

const activityTitle = (activity: DashboardActivity) => {
  if (activity.type === "stamp") {
    const count = activity.stampsEarned ?? 0;
    return `${count || 1} stamp${count === 1 ? "" : "s"} collected`;
  }
  if (activity.type === "redemption") return "Reward redeemed";
  if (activity.type === "adjustment") return "Progress adjusted";
  return activity.type;
};

const formatActivityTime = (value: string) => {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? ""
    : date.toLocaleString("en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });
};

export function CustomerDashboard() {
  const navigate = useNavigate();
  const [scannerOpen, setScannerOpen] = useState(false);
  const [scannedValue, setScannedValue] = useState("");

  const query = useQuery<CustomerHome>({
    queryKey: ["customer-dashboard"],
    queryFn: async () => (await api.get("/customer/home")).data.data,
  });

  async function handleQRScan(value: string) {
    const code = value.trim().toUpperCase();
    if (/^[2-9A-HJ-NP-Z]{10}$/.test(code)) {
      try {
        const response = await api.get(`/customer/shops/code/${code}`);
        const shopId = response.data.data.shopId as string;
        setScannerOpen(false);
        setScannedValue("");
        navigate(`/customer/explore?shopId=${encodeURIComponent(shopId)}`);
      } catch (error) {
        toast.error(apiError(error));
      }
      return;
    }
    try {
      const scannedUrl = new URL(value);
        const shopId = scannedUrl.searchParams.get("shopId");
      if (
        scannedUrl.origin === window.location.origin &&
        scannedUrl.pathname === "/customer/explore" &&
        shopId
      ) {
        setScannerOpen(false);
        setScannedValue("");
        navigate(`/customer/explore?shopId=${encodeURIComponent(shopId)}`);
        return;
      }
    } catch {
      // The value may be a non-URL QR payload.
    }
    setScannedValue(value);
  }

  if (query.isLoading) {
    return (
      <CustomerLayout>
        <div className="space-y-5 p-5 sm:p-8">
          <div className="h-56 animate-pulse rounded-[28px] bg-purple-100" />
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {Array.from({ length: 4 }).map((_, index) => (
              <div key={index} className="h-28 animate-pulse rounded-2xl bg-purple-100" />
            ))}
          </div>
        </div>
      </CustomerLayout>
    );
  }

  if (query.isError || !query.data) {
    return (
      <CustomerLayout>
        <div className="rounded-2xl border border-red-100 bg-white p-8 text-center text-sm font-medium text-red-600">
          {apiError(query.error)}
        </div>
      </CustomerLayout>
    );
  }

  const data = query.data;
  const cards = data.loyaltyCards ?? [];
  const offers = data.activeOffers ?? [];
  const activity = data.recentActivity ?? [];
  const stats = [
    { label: "Active Loyalty Cards", value: cards.filter((card) => card.status === "active").length, icon: CreditCard, color: "bg-[#f8eafa] text-[#a044b0]" },
    { label: "Total Stamps Collected", value: data.totalPoints ?? 0, icon: Sparkles, color: "bg-[#fce9f0] text-[#dc6c9a]" },
    { label: "Available Rewards", value: data.availableRewards ?? 0, icon: Gift, color: "bg-[#f0eaff] text-[#8960c5]" },
    { label: "Participating Shops", value: data.participatingShops ?? 0, icon: Store, color: "bg-[#fff0e7] text-[#dc9461]" },
  ];

  return (
    <CustomerLayout>
      <div className="text-[#32183f]">
        <section className="relative overflow-hidden rounded-[28px] bg-gradient-to-r from-[#f8dff3] via-[#f2e2fb] to-[#e9e2ff] p-7 sm:p-10">
          <div className="relative z-10 max-w-[620px]">
            <p className="flex items-center gap-2 text-sm font-semibold text-[#963ca5]">
              <Sparkles size={17} /> YOUR REWARDS SPACE
            </p>
            <h2 className="mt-4 text-3xl font-bold leading-tight text-[#51245f] sm:text-4xl">
              Hello, {data.greetingName || "Welcome Back"}!
            </h2>
            <p className="mt-3 max-w-[470px] text-sm leading-6 text-[#765b80] sm:text-base">
              Keep shopping at your favourite places, collect stamps, and unlock exciting rewards.
            </p>
            <Link
              to="/customer/explore"
              className="mt-6 inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-[#c04db5] to-[#9139b2] px-6 py-3 text-sm font-bold text-white shadow-md transition hover:-translate-y-0.5"
            >
              Explore Shops <ArrowRight size={17} />
            </Link>
          </div>
          <div className="absolute -right-8 -top-12 hidden h-64 w-64 rounded-full border-[35px] border-white/20 sm:block" />
          <div className="absolute bottom-[-70px] right-24 hidden h-48 w-48 rounded-full bg-white/20 sm:block" />
          <Gift className="absolute bottom-8 right-12 hidden text-[#a66bb5]/30 sm:block" size={110} />
        </section>

        <section className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {stats.map((stat) => {
            const Icon = stat.icon;
            return (
              <div key={stat.label} className="rounded-2xl border border-[#f1e1f2] bg-white p-5 shadow-sm">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-[#897b8e]">{stat.label}</p>
                    <h3 className="mt-2 text-3xl font-bold">{stat.value.toLocaleString("en-IN")}</h3>
                  </div>
                  <div className={`flex h-12 w-12 items-center justify-center rounded-2xl ${stat.color}`}>
                    <Icon size={23} />
                  </div>
                </div>
              </div>
            );
          })}
        </section>

        <section className="mt-10">
          <div className="mb-5 flex items-center justify-between">
            <div>
              <h2 className="text-xl font-bold">My Loyalty Cards</h2>
              <p className="mt-1 text-sm text-[#897b8e]">Track your progress and unlock rewards.</p>
            </div>
            <Link to="/customer/loyalty-cards" className="hidden items-center gap-1 text-sm font-bold text-[#963ca5] sm:flex">
              View all <ArrowRight size={16} />
            </Link>
          </div>
          {cards.length ? (
            <div className="grid gap-5 xl:grid-cols-3">
              {cards.slice(0, 3).map((card) => {
                const completed = card.status === "completed" || card.current >= card.required;
                const percentage = card.required > 0 ? Math.min(100, Math.round((card.current / card.required) * 100)) : 0;
                const Icon = getShopIcon(card.shopName);
                const colors = getCardColors(card.shopName);
                return (
                  <div key={card.id} className="overflow-hidden rounded-2xl border border-[#f1e1f2] bg-white shadow-sm">
                    <div className={`relative overflow-hidden bg-gradient-to-r ${colors.gradient} p-5 text-white`}>
                      <div className="absolute -right-5 top-5 h-24 w-24 rounded-full bg-white/10" />
                      <div className="relative z-10 flex items-center justify-between">
                        <Icon size={30} strokeWidth={1.8} />
                        <span className="rounded-full bg-white/25 px-3 py-1 text-xs font-semibold">
                          {completed ? "Completed" : "Active"}
                        </span>
                      </div>
                      <h3 className="relative z-10 mt-5 text-lg font-bold">{card.shopName}</h3>
                      <p className="relative z-10 mt-1 text-sm text-white/90">{card.offerTitle}</p>
                    </div>
                    <div className="p-5">
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-semibold">Your Progress</span>
                        <span className="text-base font-bold text-[#963ca5]">{card.current}/{card.required}</span>
                      </div>
                      <div className="mt-4 flex items-center justify-between gap-1.5">
                        {Array.from({ length: Math.min(Math.max(0, Math.ceil(card.required)), 12) }).map((_, index) => {
                          const collected = index < card.current;
                          return (
                            <div key={index} className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${collected ? `${colors.progress} text-white` : "border-2 border-dashed border-[#d9cbdc] text-[#d9cbdc]"}`}>
                              {collected && <Check size={16} strokeWidth={3} />}
                            </div>
                          );
                        })}
                      </div>
                      <div className="mt-5 flex items-center gap-3">
                        <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-[#eee2f0]">
                          <div className={`h-full rounded-full ${colors.progress}`} style={{ width: `${percentage}%` }} />
                        </div>
                        <span className="text-xs font-semibold">{percentage}%</span>
                      </div>
                      <div className="mt-5 flex items-center justify-between border-t border-[#f0e7f1] pt-4">
                        <span className="flex items-center gap-1.5 text-xs text-[#897b8e]"><Clock size={14} /> Expires: {formatDate(card.expiryDate)}</span>
                        {completed && <span className="flex items-center gap-1 text-xs font-bold text-green-600"><CheckCircle2 size={14} /> Reward unlocked</span>}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="rounded-2xl border border-dashed border-[#e8d5eb] bg-white p-8 text-center text-sm text-[#897b8e]">
              Your loyalty cards will appear here after your first purchase.
            </div>
          )}
        </section>

        <section className="mt-10">
          <div className="mb-5 flex items-center justify-between">
            <div>
              <h2 className="text-xl font-bold">Explore Shops &amp; Offers</h2>
              <p className="mt-1 text-sm text-[#897b8e]">Discover rewards waiting for you.</p>
            </div>
            <Link to="/customer/explore" className="hidden items-center gap-1 text-sm font-bold text-[#963ca5] sm:flex">Explore all <ArrowRight size={16} /></Link>
          </div>
          {offers.length ? (
            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              {offers.slice(0, 3).map((offer) => {
                const shopName = getShopName(offer.shopId);
                const Icon = getShopIcon(shopName);
                return (
                  <div key={offer._id} className="rounded-2xl border border-[#f1e1f2] bg-white p-5 shadow-sm transition hover:-translate-y-1 hover:shadow-md">
                    <div className="flex items-center gap-4">
                      <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#f9eafa] text-[#a044b0]"><Icon size={27} strokeWidth={1.8} /></div>
                      <div className="min-w-0"><h3 className="truncate font-bold">{shopName}</h3><p className="mt-1 text-xs text-[#897b8e]">{typeof offer.shopId === "object" ? offer.shopId.category : ""}</p></div>
                    </div>
                    <div className="mt-5 rounded-xl bg-[#fff5fb] p-3">
                      <p className="text-xs font-semibold text-[#963ca5]">{offer.status === "expired" || (offer.expiryDate && new Date(offer.expiryDate).getTime() < Date.now()) ? "EXPIRED OFFER" : "OFFER"}</p>
                      <p className="mt-1 text-sm font-bold">{offer.title}</p>
                      <p className="mt-1 text-xs text-[#897b8e]">{offer.rewardDescription || offer.description}</p>
                    </div>
                    <p className="mt-4 flex items-center gap-1.5 text-xs text-[#897b8e]"><Clock size={14} />{offer.status === "expired" || (offer.expiryDate && new Date(offer.expiryDate).getTime() < Date.now()) ? "Expired " : offer.startDate && new Date(offer.startDate).getTime() > Date.now() ? `Starts ${formatDate(offer.startDate)}` : "Valid until "}{offer.status === "expired" || (offer.expiryDate && new Date(offer.expiryDate).getTime() < Date.now()) ? formatDate(offer.expiryDate) : offer.startDate && new Date(offer.startDate).getTime() > Date.now() ? "" : formatDate(offer.expiryDate)}{offer.expiryDate && offer.status !== "expired" && new Date(offer.expiryDate).getTime() >= Date.now() && (!offer.startDate || new Date(offer.startDate).getTime() <= Date.now()) && <OfferExpiryCountdown expiryDate={offer.expiryDate} />}</p>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="rounded-2xl border border-dashed border-[#e8d5eb] bg-white p-8 text-center text-sm text-[#897b8e]">There are no active offers right now.</div>
          )}
        </section>

        <section className="mb-10 mt-10 rounded-2xl border border-[#f1e1f2] bg-white p-6 shadow-sm">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-bold">Recent Activity</h2>
            <Link to="/customer/history" className="text-sm font-bold text-[#963ca5]">View history</Link>
          </div>
          {activity.length ? (
            <div className="mt-5 space-y-5">
              {activity.slice(0, 8).map((item) => (
                <div key={item._id} className="flex items-center justify-between gap-3">
                  <div className="flex min-w-0 items-center gap-3">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#f9eafa] text-[#963ca5]">
                      {item.type === "redemption" ? <Gift size={21} /> : item.type === "stamp" ? <CreditCard size={21} /> : <Users size={21} />}
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-bold">{activityTitle(item)}</p>
                      <p className="mt-1 truncate text-xs text-[#897b8e]">{getShopName(item.shopId)}{typeof item.offerId === "object" && item.offerId?.title ? ` · ${item.offerId.title}` : ""}</p>
                    </div>
                  </div>
                  <span className="whitespace-nowrap text-xs text-[#a99baa]">{formatActivityTime(item.createdAt)}</span>
                </div>
              ))}
            </div>
          ) : (
            <p className="mt-5 rounded-xl bg-[#fff8fd] p-6 text-center text-sm text-[#897b8e]">Your recent loyalty activity will appear here.</p>
          )}
        </section>
      </div>

      <button
        onClick={() => setScannerOpen(true)}
        aria-label="Open QR scanner"
        className="fixed bottom-7 right-7 z-40 flex h-16 w-16 items-center justify-center rounded-full bg-gradient-to-br from-[#c04db5] to-[#9139b2] text-white shadow-[0_8px_25px_rgba(151,55,174,0.35)] transition hover:-translate-y-1 hover:scale-105"
      >
        <Plus size={32} />
      </button>

      <CustomerQRScanner isOpen={scannerOpen} onClose={() => setScannerOpen(false)} onScan={handleQRScan} />

      {scannedValue && (
        <div className="fixed bottom-28 right-7 z-40 max-w-[280px] rounded-xl border border-[#e8d5eb] bg-white p-4 text-sm shadow-lg">
          <p className="font-bold text-[#8735a5]">QR detected</p>
          <p className="mt-1 break-all text-xs text-[#78677f]">{scannedValue}</p>
          <p className="mt-2 text-xs text-[#a99baa]">Scan a Loyalty Rewards shop QR to view its current offers.</p>
        </div>
      )}
    </CustomerLayout>
  );
}

export default CustomerDashboard;
