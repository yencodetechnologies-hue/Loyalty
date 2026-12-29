import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  ArrowRight,
  Activity,
  CakeSlice,
  Check,
  CheckCircle2,
  Clock,
  Coffee,
  CreditCard,
  Gift,
  GlassWater,
  Plus,
  Sparkles,
  Star,
  Store,
  Users,
} from "lucide-react";
import CustomerLayout from "../../pages/customer/CustomerLayout";
import { OfferExpiryCountdown } from "../../components/OfferExpiryCountdown";
import { CustomerQRScanner } from "./CustomerQRScanner";
import { api, apiError } from "../../services/api";
import customerHero from "../../assets/CustomerLoginLeft.png";
import { ShopPageHero } from "../../components/ShopPageHero";
import { ShopPageStats } from "../../components/ShopPageStats";

type ShopSummary = {
  _id?: string;
  name?: string;
  category?: string;
  city?: string;
  logo?: string;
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
    { label: "Active Loyalty Cards", value: cards.filter((card) => card.status === "active").length, icon: CreditCard, tone: "purple" as const },
    { label: "Total Stamps Collected", value: data.totalPoints ?? 0, icon: Sparkles, tone: "pink" as const },
    { label: "Available Rewards", value: data.availableRewards ?? 0, icon: Gift, tone: "purple" as const },
    { label: "Participating Shops", value: data.participatingShops ?? 0, icon: Store, tone: "orange" as const },
  ];
  const featuredOffers = offers.slice(0, 3);

  return (
    <CustomerLayout>
      <div className="space-y-3 text-[#32104f]">
        <ShopPageHero title={`Hello, ${data.greetingName || "Welcome Back"}!`} description="Keep shopping at your favourite places, collect stamps, and unlock exciting rewards." image={customerHero} imageAlt="Shopping bag, gift and loyalty card" imageAlignRight />
        <ShopPageStats label="Customer overview" stats={stats} />
        <section className="grid gap-4 xl:grid-cols-2">
          <div className="mb-0 flex items-end justify-between gap-3 xl:col-span-2">
            <div className="flex items-center gap-3"><CreditCard className="text-[#a317b6]" size={34} strokeWidth={2.6} /><div><h2 className="text-2xl font-extrabold tracking-tight sm:text-[27px]">My Loyalty Cards</h2><p className="text-sm text-[#655574] sm:text-base">Track your progress and unlock rewards.</p></div></div>
            <Link to="/customer/loyalty-cards" className="inline-flex shrink-0 items-center gap-1 text-sm font-extrabold text-[#8d00a7] sm:text-base">View all <ArrowRight size={20} /></Link>
          </div>
          {cards.length ? (
            <div className="grid gap-4">
              {cards.slice(0, 1).map((card) => {
                const completed = card.status === "completed" || card.current >= card.required;
                const percentage = card.required > 0 ? Math.min(100, Math.round((card.current / card.required) * 100)) : 0;
                const Icon = getShopIcon(card.shopName);
                const colors = getCardColors(card.shopName);
                return (
                  <div key={card.id} className="overflow-hidden rounded-[18px] border border-[#e8cafa] bg-white shadow-[0_5px_12px_rgba(95,30,118,.08)]">
                    <div className={`relative min-h-[150px] overflow-hidden bg-gradient-to-r ${colors.gradient} px-7 py-5 text-white`}>
                      <div className="absolute -bottom-12 right-4 h-28 w-28 rounded-full bg-white/10" />
                      <div className="relative z-10 flex items-center justify-between">
                        <Icon size={30} strokeWidth={1.8} />
                        <span className="rounded-full bg-white/25 px-3 py-1 text-xs font-semibold">
                          {completed ? "Completed" : "Active"}
                        </span>
                      </div>
                      <h3 className="relative z-10 mt-4 text-xl font-extrabold">{card.shopName}</h3>
                      <p className="relative z-10 mt-1 text-sm text-white/90">{card.offerTitle}</p>
                    </div>
                    <div className="px-7 py-4">
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-semibold">Your Progress</span>
                        <span className="text-base font-bold text-[#963ca5]">{card.current}/{card.required}</span>
                      </div>
                      <div className="mt-3 flex items-center gap-1.5">
                        {Array.from({ length: Math.min(Math.max(0, Math.ceil(card.required)), 12) }).map((_, index) => {
                          const collected = index < card.current;
                          return (
                            <div key={index} className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-[8px] ${collected ? `${colors.progress} text-white` : "border-2 border-dashed border-[#d9cbdc] text-[#d9cbdc]"}`}>
                              {collected ? <Check size={16} strokeWidth={3} /> : <Star size={16} />}
                            </div>
                          );
                        })}
                      </div>
                      <div className="mt-2 flex items-center gap-3">
                        <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-[#eee2f0]">
                          <div className={`h-full rounded-full ${colors.progress}`} style={{ width: `${percentage}%` }} />
                        </div>
                        <span className="text-xs font-semibold">{percentage}%</span>
                      </div>
                      <div className="mt-3 flex items-center justify-between border-t border-[#f0e7f1] pt-3">
                        <span className="flex items-center gap-1.5 text-xs text-[#897b8e]"><Clock size={14} /> Expires: {formatDate(card.expiryDate)}</span>
                        {completed && <span className="flex items-center gap-1 text-xs font-bold text-green-600"><CheckCircle2 size={14} /> Reward unlocked</span>}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="rounded-[18px] border border-dashed border-[#e8d5eb] bg-white p-8 text-center text-sm text-[#897b8e]">
              Your loyalty cards will appear here after your first purchase.
            </div>
          )}
          <div className="relative flex min-h-[260px] items-center overflow-hidden rounded-[18px] border border-[#e8cafa] bg-gradient-to-br from-[#f6e8ff] via-[#fbf2ff] to-[#f1dcff] px-7 py-7">
            <div className="pointer-events-none absolute bottom-0 right-0 h-20 w-full bg-[#efd7fa]/45" style={{ clipPath: "polygon(0 72%, 20% 42%, 38% 68%, 54% 28%, 72% 59%, 87% 30%, 100% 52%, 100% 100%, 0 100%)" }} />
            <div className="relative z-10 max-w-[57%]"><h3 className="text-3xl font-extrabold leading-tight tracking-tight sm:text-[34px]">Collect Stamps,<br />Earn Rewards!</h3><p className="mt-3 max-w-sm text-base leading-6 text-[#655574]">Shop at your favourite places, complete your stamps, and redeem exciting rewards.</p><Link to="/customer/explore" className="mt-6 inline-flex items-center gap-3 rounded-[14px] bg-gradient-to-r from-[#a519b3] to-[#85009a] px-6 py-3.5 font-extrabold text-white shadow-md">Explore Offers <ArrowRight size={21} /></Link></div>
            <div className="absolute right-5 top-1/2 flex h-36 w-40 -translate-y-1/2 rotate-[-5deg] flex-col justify-center rounded-[28px] border-[9px] border-[#c88cff] bg-white/90 p-4 shadow-[0_12px_22px_rgba(133,0,154,.18)] sm:right-8 sm:h-40 sm:w-48"><div className="absolute -right-1 -top-9 h-14 w-8 rotate-12 rounded-full bg-gradient-to-b from-[#ff69b7] to-[#bf20a0] shadow-md" /><div className="flex justify-around text-[#f02aa2]"><Star fill="currentColor" size={25}/><Star className="text-[#dec8f4]" fill="currentColor" size={25}/><Star className="text-[#dec8f4]" fill="currentColor" size={25}/></div><div className="mt-3 h-2 rounded-full bg-[#e8d7f5]" /></div>
          </div>
        </section>

        <section>
          <div className="mb-4 flex items-end justify-between gap-3">
            <div className="flex items-center gap-3"><Store className="text-[#a317b6]" size={34} strokeWidth={2.6} /><div><h2 className="text-2xl font-extrabold tracking-tight sm:text-[27px]">Explore Shops &amp; Offers</h2><p className="text-sm text-[#655574] sm:text-base">Discover rewards waiting for you.</p></div></div>
            <Link to="/customer/explore" className="inline-flex shrink-0 items-center gap-1 text-sm font-extrabold text-[#8d00a7] sm:text-base">Explore all <ArrowRight size={20} /></Link>
          </div>
          {offers.length ? (
            <div className="grid gap-4 lg:grid-cols-3">
              {featuredOffers.map((offer) => {
                const shopName = getShopName(offer.shopId);
                const Icon = getShopIcon(shopName);
                const shopLogo = typeof offer.shopId === "object" ? offer.shopId.logo : undefined;
                const expired = offer.status === "expired" || Boolean(offer.expiryDate && new Date(offer.expiryDate).getTime() < Date.now());
                return (
                  <Link key={offer._id} to={`/customer/explore${typeof offer.shopId === "object" && offer.shopId._id ? `?shopId=${encodeURIComponent(offer.shopId._id)}` : ""}`} className="flex min-h-[190px] gap-3 rounded-[18px] border border-[#e8cafa] bg-white p-3 shadow-[0_4px_12px_rgba(95,30,118,.07)] transition hover:-translate-y-0.5 hover:shadow-md">
                    <div className="flex w-[92px] shrink-0 items-center justify-center overflow-hidden rounded-[14px] bg-gradient-to-br from-[#fbe6f5] to-[#f2e7ff] sm:w-[110px]">{shopLogo ? <img src={shopLogo} alt={`${shopName} logo`} className="h-full w-full object-cover" /> : <Icon size={42} strokeWidth={1.7} className="text-[#b02abd]" />}</div>
                    <div className="min-w-0 flex-1 py-1">
                      <div className="flex items-center justify-between gap-2"><h3 className="truncate text-lg font-extrabold">{shopName}</h3><span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#faf3fd] text-[#655574]"><ArrowRight size={19}/></span></div>
                      <p className="text-xs text-[#655574]">{typeof offer.shopId === "object" ? offer.shopId.category : ""}</p>
                      <div className="mt-2 rounded-[12px] bg-[#fff0fa] px-3 py-2"><p className="text-xs font-extrabold text-[#c00c8e]">{expired ? "EXPIRED OFFER" : "OFFER"}</p><p className="mt-0.5 line-clamp-1 text-sm font-extrabold">{offer.title}</p><p className="mt-0.5 line-clamp-1 text-sm text-[#655574]">{offer.rewardDescription || offer.description}</p></div>
                      <p className="mt-2 flex flex-wrap items-center gap-1 text-[11px] text-[#655574]"><Clock size={15} />{expired ? "Expired " : "Valid until "}{formatDate(offer.expiryDate)}{offer.expiryDate && !expired && <OfferExpiryCountdown expiryDate={offer.expiryDate} />}</p>
                    </div>
                  </Link>
                );
              })}
            </div>
          ) : (
            <div className="rounded-[18px] border border-dashed border-[#e8d5eb] bg-white p-8 text-center text-sm text-[#897b8e]">There are no active offers right now.</div>
          )}
        </section>

        <section className="mb-10 rounded-[18px] border border-[#e8cafa] bg-white px-4 py-4 shadow-[0_5px_12px_rgba(95,30,118,.07)] sm:px-6">
          <div className="flex items-center justify-between border-b border-[#f2e5f6] pb-3"><div className="flex items-center gap-3"><Activity className="text-[#a317b6]" size={35} strokeWidth={2.5}/><h2 className="text-2xl font-extrabold tracking-tight sm:text-[27px]">Recent Activity</h2></div>
            <Link to="/customer/history" className="inline-flex items-center gap-1 text-sm font-extrabold text-[#8d00a7] sm:text-base">View history <ArrowRight size={20}/></Link>
          </div>
          {activity.length ? (
            <div>
              {activity.slice(0, 5).map((item) => (
                <div key={item._id} className="flex items-center justify-between gap-3 border-b border-[#f2e5f6] px-1 py-2.5 last:border-0 sm:px-3">
                  <div className="flex min-w-0 items-center gap-3">
                    <div className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-[14px] ${item.type === "redemption" ? "bg-[#fbdcf2] text-[#e61f9a]" : "bg-[#f1ddfb] text-[#9d18b4]"}`}>
                      {item.type === "redemption" ? <Gift size={21} /> : item.type === "stamp" ? <CreditCard size={21} /> : <Users size={21} />}
                    </div>
                    <div className="min-w-0">
                      <p className="text-base font-extrabold">{activityTitle(item)}</p>
                      <p className="mt-0.5 truncate text-sm text-[#655574]">{getShopName(item.shopId)}{typeof item.offerId === "object" && item.offerId?.title ? ` · ${item.offerId.title}` : ""}</p>
                    </div>
                  </div>
                  <span className="whitespace-nowrap text-xs font-semibold text-[#655574] sm:text-sm">{formatActivityTime(item.createdAt)}</span>
                </div>
              ))}
            </div>
          ) : (
            <p className="mt-4 rounded-xl bg-[#fff8fd] p-6 text-center text-sm text-[#897b8e]">Your recent loyalty activity will appear here.</p>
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
