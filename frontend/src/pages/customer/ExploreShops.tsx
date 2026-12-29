import { useEffect, useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useSearchParams } from "react-router-dom";
import { toast } from "sonner";
import {
  ArrowLeft,
  ArrowRight,
  CakeSlice,
  Check,
  Clock,
  Coffee,
  Flower2,
  Gift,
  GlassWater,
  LoaderCircle,
  MapPin,
  Navigation,
  QrCode,
  Search,
  SlidersHorizontal,
  Sprout,
  Store,
  X,
} from "lucide-react";
import CustomerLayout from "../../pages/customer/CustomerLayout";
import { SearchField } from "../../components/ui";
import { QRCodeImage } from "../../components/QRCodeImage";
import { OfferExpiryCountdown } from "../../components/OfferExpiryCountdown";
import { api, apiError } from "../../services/api";
import exploreHero from "../../assets/shopadmin-hero.png";
import { ShopPageHero } from "../../components/ShopPageHero";

type ShopOffer = {
  _id: string;
  title: string;
  description?: string;
  rewardDescription?: string;
  startDate: string;
  expiryDate: string;
  status: "active" | "inactive" | "expired";
  rewardType: "stamps" | "spend";
  requiredStamps?: number;
  spendThreshold?: number;
};

type ExploreShop = {
  _id: string;
  name: string;
  category: string;
  description?: string;
  city?: string;
  address?: string;
  logo?: string;
  offers: ShopOffer[];
};

type ShopListResponse = {
  items: ExploreShop[];
  categories: string[];
  total: number;
};

type ShopDetailResponse = {
  shop: ExploreShop;
  offers: ShopOffer[];
  activatedOfferIds: string[];
};

const getShopIcon = (shop: ExploreShop) => {
  const name = `${shop.name} ${shop.category}`.toLowerCase();
  if (name.includes("juice") || name.includes("drink")) return GlassWater;
  if (name.includes("bakery") || name.includes("cake")) return CakeSlice;
  if (name.includes("cafe") || name.includes("café") || name.includes("coffee")) return Coffee;
  if (name.includes("beauty") || name.includes("salon")) return Flower2;
  if (name.includes("organic") || name.includes("garden")) return Sprout;
  return Store;
};

const getShopGradient = (category: string) => {
  const value = category.toLowerCase();
  if (value.includes("bakery")) return "from-purple-100 to-violet-100";
  if (value.includes("cafe") || value.includes("coffee")) return "from-orange-100 to-amber-100";
  if (value.includes("beauty") || value.includes("salon")) return "from-fuchsia-100 to-pink-100";
  if (value.includes("fashion")) return "from-blue-100 to-indigo-100";
  if (value.includes("organic")) return "from-green-100 to-emerald-100";
  return "from-pink-100 to-rose-100";
};

const formatDateTime = (value: string) => {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? "Date unavailable"
    : date.toLocaleString("en-IN", {
        day: "2-digit",
        month: "long",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
        timeZoneName: "short",
      });
};

const isOfferExpired = (offer: ShopOffer) => new Date(offer.expiryDate).getTime() < Date.now();
const isOfferAvailable = (offer: ShopOffer) =>
  offer.status === "active" &&
  new Date(offer.startDate).getTime() <= Date.now() &&
  !isOfferExpired(offer);

export function ExploreShops() {
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All");
  const [selectedLocation, setSelectedLocation] = useState("All Locations");
  const [locationStatus, setLocationStatus] = useState<"idle" | "loading" | "detected" | "manual" | "error">("idle");
  const [locationMessage, setLocationMessage] = useState("");
  const [isLocationOpen, setIsLocationOpen] = useState(false);
  const [searchParams, setSearchParams] = useSearchParams();
  const selectedShopId = searchParams.get("shopId");
  const [qrOffer, setQrOffer] = useState<ShopOffer | null>(null);
  const [qrToken, setQrToken] = useState("");
  const [qrAccessCode, setQrAccessCode] = useState("");
  const [qrLoading, setQrLoading] = useState(false);
  const [qrError, setQrError] = useState("");
  const [qrExpiresIn, setQrExpiresIn] = useState(0);

  useEffect(() => {
    if (!qrToken || qrExpiresIn <= 0) return;
    const timer = window.setInterval(() => {
      setQrExpiresIn((seconds) => Math.max(0, seconds - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [qrToken, qrExpiresIn > 0]);

  const shopsQuery = useQuery<ShopListResponse>({
    queryKey: ["customer-shops"],
    queryFn: async () =>
      (await api.get("/customer/shops", { params: { page: 1, limit: 100 } })).data.data,
  });

  const selectedShopQuery = useQuery<ShopDetailResponse>({
    queryKey: ["customer-shop", selectedShopId],
    queryFn: async () =>
      (await api.get(`/customer/shops/${selectedShopId}`)).data.data,
    enabled: Boolean(selectedShopId),
  });

  const shops = shopsQuery.data?.items ?? [];
  const categories = ["All", ...(shopsQuery.data?.categories ?? [])];
  const availableLocations = [
    "All Locations",
    ...Array.from(new Set(shops.map((shop) => shop.city).filter((city): city is string => Boolean(city)))).sort(),
  ];

  const filteredShops = useMemo(() => {
    const query = search.trim().toLowerCase();
    return shops.filter((shop) => {
      const matchesSearch =
        !query ||
        shop.name.toLowerCase().includes(query) ||
        shop.category.toLowerCase().includes(query) ||
        (shop.city ?? "").toLowerCase().includes(query);
      const matchesCategory = category === "All" || shop.category === category;
      const matchesLocation =
        selectedLocation === "All Locations" ||
        (shop.city ?? "").toLowerCase() === selectedLocation.toLowerCase();
      return matchesSearch && matchesCategory && matchesLocation;
    });
  }, [shops, search, category, selectedLocation]);

  const selectedShop = selectedShopQuery.data?.shop;
  const selectedOffers = selectedShopQuery.data?.offers ?? [];
  const activatedOfferIds = new Set(selectedShopQuery.data?.activatedOfferIds ?? []);

  const activateOffer = async (offer: ShopOffer) => {
    try {
      await api.post(`/customer/offers/${offer._id}/activate`);
      await selectedShopQuery.refetch();
      toast.success("Offer activated. You can now get its QR code.");
    } catch (error) {
      toast.error(apiError(error));
    }
  };

  useEffect(() => {
    setQrOffer(null);
    setQrToken("");
    setQrAccessCode("");
    setQrError("");
  }, [selectedShopId]);

  const setSelectedShop = (shopId: string | null) => {
    const next = new URLSearchParams(searchParams);
    if (shopId) next.set("shopId", shopId);
    else next.delete("shopId");
    setSearchParams(next);
  };

  const detectLocation = () => {
    if (!navigator.geolocation) {
      setLocationStatus("error");
      setLocationMessage("Location detection is not supported by your browser. Please select your city.");
      return;
    }

    setLocationStatus("loading");
    setLocationMessage("Detecting your location...");
    navigator.geolocation.getCurrentPosition(
      async ({ coords }) => {
        try {
          const response = await fetch(
            `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${coords.latitude}&lon=${coords.longitude}`
          );
          if (!response.ok) throw new Error("Unable to identify your city.");
          const data = await response.json();
          const address = data.address || {};
          const city = address.city || address.town || address.municipality || address.village || address.county;
          if (!city) throw new Error("Could not identify your city.");
          setSelectedLocation(city);
          setLocationStatus("detected");
          setLocationMessage(`Showing shops near ${city}.`);
          setIsLocationOpen(false);
        } catch {
          setLocationStatus("error");
          setLocationMessage("We couldn't identify your city. Please select it manually.");
        }
      },
      (error) => {
        setLocationStatus("error");
        setLocationMessage(
          error.code === error.PERMISSION_DENIED
            ? "Location permission denied. Please select your city manually."
            : "Your location is currently unavailable. Please select your city."
        );
      },
      { enableHighAccuracy: false, timeout: 10000, maximumAge: 300000 }
    );
  };

  const handleManualLocation = (city: string) => {
    setSelectedLocation(city);
    setLocationStatus("manual");
    setLocationMessage(city === "All Locations" ? "Showing shops in all locations." : `Showing shops in ${city}.`);
    setIsLocationOpen(false);
  };

  const generateOfferQr = async (offer: ShopOffer) => {
    setQrOffer(offer);
    setQrToken("");
    setQrError("");
    setQrLoading(true);
    try {
      const response = await api.post("/qr/generate", { offerId: offer._id });
      setQrToken(response.data.data.token);
      setQrAccessCode(response.data.data.accessCode);
      setQrExpiresIn(response.data.data.expiresIn);
    } catch (error) {
      setQrError(apiError(error));
    } finally {
      setQrLoading(false);
    }
  };

  const closeOfferModal = () => {
    setSelectedShop(null);
    setQrOffer(null);
  };

  return (
    <CustomerLayout>
      <div className="min-h-screen bg-[#fff8fd]">
        <div className="mx-auto w-full max-w-[1400px]">
          <ShopPageHero title="Explore Shops" description="Discover participating shops, explore exclusive offers, and start collecting loyalty rewards wherever you shop." image={exploreHero} imageAlt="Loyalty rewards storefront" />

          <div className="mt-2.5 flex flex-col gap-2 md:flex-row">
            <div className="relative flex-1">
              <SearchField
                icon={<Search size={19} />}
                iconClassName="text-[#a99baa]"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search shops or categories..."
                className="w-full rounded-[9px] border border-[#ead9ed] bg-white py-2.5 pl-10 pr-3 text-sm outline-none transition focus:border-[#bd75c9] focus:ring-2 focus:ring-[#f5e5f7]"
              />
            </div>

            <div className="relative flex w-full min-w-0 items-center gap-1 rounded-[9px] border border-[#ead9ed] bg-white p-1 shadow-sm transition hover:border-[#d9b5df] md:w-auto md:min-w-[275px]">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[7px] bg-[#f8eafa] text-[#a044b0]"><MapPin size={16} /></div>
              <div className="relative min-w-0 flex-1">
                <button
                  type="button"
                  onClick={() => setIsLocationOpen((open) => !open)}
                  aria-expanded={isLocationOpen}
                  aria-label="Choose your city"
                  className="flex w-full items-center justify-between gap-2 rounded-[7px] px-1.5 py-1 text-left outline-none transition hover:bg-[#fff8fd]"
                >
                  <span className="min-w-0">
                    <span className="block text-[10px] font-semibold text-[#897b8e]">Your Location</span>
                    <span className="block truncate text-xs font-bold text-[#32104f]">{selectedLocation}</span>
                  </span>
                  <ArrowRight size={17} className={`shrink-0 text-[#a044b0] transition-transform ${isLocationOpen ? "rotate-90" : ""}`} />
                </button>
                {isLocationOpen && (
                  <>
                    <button type="button" aria-label="Close location dropdown" className="fixed inset-0 z-30 cursor-default" onClick={() => setIsLocationOpen(false)} />
                    <div className="absolute left-0 top-full z-40 mt-3 w-[min(240px,calc(100vw-48px))] overflow-hidden rounded-2xl border border-[#f0e1f1] bg-white p-2 shadow-[0_12px_35px_rgba(80,35,90,0.14)]">
                      <div className="px-3 pb-2 pt-2">
                        <p className="text-[10px] font-bold uppercase tracking-widest text-[#a99baa]">Select your city</p>
                        <p className="mt-1 text-xs text-[#897b8e]">Find participating shops near you</p>
                      </div>
                      <div className="max-h-[260px] space-y-1 overflow-y-auto">
                        {availableLocations.map((city) => {
                          const selected = selectedLocation.toLowerCase() === city.toLowerCase();
                          return (
                            <button key={city} type="button" onClick={() => handleManualLocation(city)} className={`flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-sm transition ${selected ? "bg-[#f8eafa] font-bold text-[#963ca5]" : "text-[#65566d] hover:bg-[#fff6fc] hover:text-[#963ca5]"}`}>
                              <span className="flex items-center gap-3"><MapPin size={16} className={selected ? "text-[#a044b0]" : "text-[#b6a6ba]"} />{city}</span>
                              {selected && <Check size={17} className="text-[#963ca5]" />}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </>
                )}
              </div>
              <button type="button" onClick={detectLocation} disabled={locationStatus === "loading"} title="Use my current location" className="flex shrink-0 items-center gap-1 rounded-[7px] bg-[#f8eafa] px-2.5 py-2 text-xs font-bold text-[#963ca5] transition hover:bg-[#f1dcf5] disabled:cursor-not-allowed disabled:opacity-60">
                {locationStatus === "loading" ? <LoaderCircle size={15} className="animate-spin" /> : <Navigation size={15} />}
                <span>{locationStatus === "loading" ? "Locating" : "Detect"}</span>
              </button>
            </div>
          </div>

          {locationMessage && (
            <div className={`mt-3 flex items-center gap-2 text-xs ${locationStatus === "error" ? "text-amber-700" : "text-[#963ca5]"}`}><MapPin size={14} />{locationMessage}</div>
          )}

          <div className="mt-2.5">
            <div className="flex flex-wrap items-center gap-2">
              <div className="mr-1 flex items-center gap-2 text-xs font-bold text-[#65566d]"><SlidersHorizontal size={15} />Filter by Category</div>
              {categories.map((item) => (
                <button key={item} onClick={() => setCategory(item)} className={`rounded-[8px] px-3.5 py-1.5 text-xs font-semibold transition ${category === item ? "bg-gradient-to-r from-[#a519b3] to-[#85009a] text-white" : "border border-[#ead9ed] bg-white text-[#78677f] hover:bg-[#f9effa]"}`}>
                  {item}
                </button>
              ))}
            </div>
          </div>

          <div className="mb-1.5 mt-2.5 flex items-center gap-2">
              <div className="flex h-6 w-6 items-center justify-center rounded-[6px] bg-[#f8eafa] text-[#a044b0]"><Store size={15}/></div>
            <div><h2 className="text-base font-extrabold leading-5 text-[#32104f]">Participating Shops</h2><p className="text-[11px] text-[#897b8e]">{shopsQuery.isLoading ? "Loading shops..." : `${filteredShops.length} shops found${selectedLocation === "All Locations" ? "" : ` in ${selectedLocation}`}`}</p></div>
          </div>

          {shopsQuery.isLoading ? (
            <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {Array.from({ length: 3 }).map((_, index) => <div key={index} className="h-[185px] animate-pulse rounded-[10px] bg-purple-100" />)}
            </div>
          ) : shopsQuery.isError ? (
            <div className="rounded-2xl border border-red-100 bg-white p-8 text-center text-sm text-red-600">{apiError(shopsQuery.error)}</div>
          ) : filteredShops.length ? (
            <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {filteredShops.map((shop) => {
                const Icon = getShopIcon(shop);
                const offer = shop.offers?.find(isOfferAvailable) ?? shop.offers?.[0];
                const offerExpired = offer ? isOfferExpired(offer) : false;
                return (
                  <div key={shop._id} className="overflow-hidden rounded-[10px] border border-[#f0d8ee] bg-white shadow-[0_3px_10px_rgba(91,20,111,.06)] transition hover:-translate-y-0.5 hover:shadow-md">
                    <div className={`relative flex h-[58px] items-center justify-center overflow-hidden bg-gradient-to-br ${getShopGradient(shop.category)}`}>
                      {shop.logo ? <img src={shop.logo} alt={`${shop.name} logo`} className="h-full w-full object-cover" /> : <Icon size={42} strokeWidth={1.5} className="text-[#963ca5]" />}
                      <span className={`absolute right-1.5 top-1.5 inline-flex items-center gap-1 rounded-full bg-white/95 px-2 py-0.5 text-[8px] font-bold ${offer ? (isOfferAvailable(offer) ? "text-[#33824c]" : offerExpired ? "text-[#d52b91]" : "text-[#8a399b]") : "text-[#8a399b]"}`}><span className={`h-1.5 w-1.5 rounded-full ${offer ? (isOfferAvailable(offer) ? "bg-[#37c66b]" : offerExpired ? "bg-[#ed238f]" : "bg-[#aaa]") : "bg-[#aaa]"}`} />{offer ? (isOfferAvailable(offer) ? "Active Offer" : offerExpired ? "Expired Offer" : "Offer unavailable") : "Shop"}</span>
                    </div>
                    <div className="p-2">
                      <div className="flex items-center justify-between gap-2">
                        <div className="min-w-0"><h3 className="truncate text-sm font-extrabold leading-5 text-[#32104f]">{shop.name}</h3><p className="text-[11px] leading-4 text-[#655574]">{shop.category}</p></div>
                        <Store size={14} className="shrink-0 text-[#a044b0]" />
                      </div>
                      <div className="mt-1 rounded-[6px] bg-[#fff0fa] px-2 py-1">
                        <div className="flex items-center gap-1 text-[9px] font-extrabold uppercase tracking-wide text-[#c00c8e]"><Gift size={12} />{offer ? (isOfferAvailable(offer) ? "Active Offer" : offerExpired ? "Expired Offer" : "Scheduled Offer") : "Offers"}</div>
                        <p className="truncate text-[11px] font-extrabold leading-4 text-[#32104f]">{offer?.title ?? "See all current offers"}</p>
                      </div>
                      <p className="mt-1 flex items-center gap-1 truncate text-[10px] leading-4 text-[#655574]"><Clock size={11} className="shrink-0" />{offer ? (offerExpired ? `Expired ${formatDateTime(offer.expiryDate)}` : isOfferAvailable(offer) ? <>Valid until {formatDateTime(offer.expiryDate)}<OfferExpiryCountdown expiryDate={offer.expiryDate} /></> : offer.status === "inactive" ? "Deactivated by the shop" : `Starts ${formatDateTime(offer.startDate)}`) : "No offers listed"}</p>
                      <button type="button" onClick={() => setSelectedShop(shop._id)} className="mt-1.5 flex w-full items-center justify-center gap-1 rounded-[6px] bg-gradient-to-r from-[#a519b3] to-[#85009a] py-1.5 text-xs font-extrabold text-white transition hover:opacity-90">
                        View Offers <ArrowRight size={14} />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="rounded-2xl border border-dashed border-[#dfc9e3] bg-white px-5 py-16 text-center">
              <Store className="mx-auto text-[#bd8ac7]" size={38} />
              <h3 className="mt-4 text-lg font-bold text-[#51245f]">No shops found</h3>
              <p className="mt-2 text-sm text-[#897b8e]">There are currently no participating shops matching these filters.</p>
              <button onClick={() => { setSearch(""); setCategory("All"); setSelectedLocation("All Locations"); }} className="mt-5 font-bold text-[#963ca5]">Clear filters</button>
            </div>
          )}
        </div>

        {selectedShopId && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#24152d]/60 p-4 backdrop-blur-sm" onClick={closeOfferModal}>
            <div role="dialog" aria-modal="true" aria-labelledby="offer-modal-title" className="relative max-h-[90vh] w-full max-w-[520px] overflow-y-auto rounded-[26px] bg-white shadow-2xl" onClick={(event) => event.stopPropagation()}>
              {selectedShopQuery.isLoading ? (
                <div className="flex min-h-[360px] items-center justify-center"><LoaderCircle size={30} className="animate-spin text-[#963ca5]" /></div>
              ) : selectedShopQuery.isError || !selectedShop ? (
                <div className="p-8 text-center"><p className="text-sm text-red-600">{selectedShopQuery.isError ? apiError(selectedShopQuery.error) : "Shop not found."}</p><button onClick={closeOfferModal} className="mt-5 rounded-full bg-purple-700 px-5 py-2 text-sm font-bold text-white">Close</button></div>
              ) : (
                <>
                  <div className={`relative flex h-36 items-center justify-center bg-gradient-to-br ${getShopGradient(selectedShop.category)}`}>
                    <button type="button" onClick={closeOfferModal} aria-label="Close shop offers" className="absolute left-4 top-4 flex h-10 w-10 items-center justify-center rounded-full border border-white/60 bg-white/90 text-[#963ca5] shadow-sm"><ArrowLeft size={20} /></button>
                    <button type="button" onClick={closeOfferModal} aria-label="Close" className="absolute right-4 top-4 flex h-10 w-10 items-center justify-center rounded-full border border-white/60 bg-white/90 text-[#963ca5] shadow-sm"><X size={18} /></button>
                    {(() => { const Icon = getShopIcon(selectedShop); return <Icon size={60} strokeWidth={1.5} className="text-[#963ca5]" />; })()}
                  </div>
                  <div className="p-6">
                    <p className="text-xs font-bold uppercase tracking-widest text-[#a044b0]">Shop Offers</p>
                    <h2 id="offer-modal-title" className="mt-2 text-2xl font-bold text-[#32183f]">{selectedShop.name}</h2>
                    <p className="mt-2 text-sm text-[#897b8e]">{selectedShop.description}</p>
                    <p className="mt-3 flex items-center gap-2 text-sm text-[#897b8e]"><MapPin size={16} className="text-[#a044b0]" />{[selectedShop.city, selectedShop.address].filter(Boolean).join(" · ") || "Location unavailable"}</p>

                    {qrOffer ? (
                      <div className="mt-5 rounded-2xl border border-[#ead9ed] bg-[#fffaff] p-5 text-center">
                        <button type="button" onClick={() => { setQrOffer(null); setQrToken(""); setQrError(""); }} className="mb-4 inline-flex items-center gap-2 text-sm font-bold text-[#8735a5]"><ArrowLeft size={16} /> Back to offers</button>
                        <h3 className="text-lg font-bold text-[#32183f]">{qrOffer.title}</h3>
                        <p className="mt-1 text-xs text-[#897b8e]">Show this offer QR to the shopkeeper after your purchase.</p>
                        <div className="mx-auto mt-4 flex min-h-[220px] w-[220px] items-center justify-center rounded-xl bg-white p-2 shadow-sm">
                          {qrLoading ? <LoaderCircle size={26} className="animate-spin text-[#963ca5]" /> : qrToken && qrExpiresIn > 0 ? <QRCodeImage value={qrToken} size={200} alt={`${qrOffer.title} purchase QR`} className="h-[200px] w-[200px]" /> : null}
                        </div>
                        {qrError && <p className="mt-3 text-sm text-red-600">{qrError}</p>}
                        {qrToken && qrExpiresIn > 0 && <><p className="mt-3 text-xs text-[#897b8e]">This QR and code expire in <strong className="text-rose-600">{qrExpiresIn}s</strong>.</p><p className="mt-2 text-xs text-[#897b8e]">If scanning fails, ask the shop staff to enter this code:</p><p className="mt-1 font-mono text-2xl font-bold tracking-[0.25em] text-[#8735a5]">{qrAccessCode}</p></>}
                        {qrToken && qrExpiresIn === 0 && <p className="mt-3 text-sm font-semibold text-rose-600">QR and code expired. Generate a fresh QR.</p>}
                        <button type="button" disabled={qrLoading} onClick={() => void generateOfferQr(qrOffer)} className="mt-4 rounded-full border border-[#e8d5eb] px-5 py-2 text-sm font-semibold text-[#8735a5] disabled:opacity-50">Generate a fresh QR</button>
                      </div>
                    ) : (
                      <div className="mt-5 space-y-3">
                        {selectedOffers.length ? selectedOffers.map((offer) => (
                          <div key={offer._id} className="rounded-xl border border-[#f0e1f1] bg-[#fffaff] p-4">
                            <div className="flex items-start justify-between gap-3">
                              <div><h3 className="font-bold text-[#51245f]">{offer.title}</h3><p className="mt-1 text-xs text-[#897b8e]">{offer.rewardDescription || offer.description || "Loyalty reward"}</p></div>
                              <Gift size={19} className="shrink-0 text-[#a044b0]" />
                            </div>
                            <div className="mt-3 flex items-center justify-between gap-3">
                              <span className={`flex items-center gap-1.5 text-xs ${isOfferExpired(offer) ? "font-semibold text-rose-600" : "text-[#897b8e]"}`}><Clock size={14} />{isOfferExpired(offer) ? `Expired ${formatDateTime(offer.expiryDate)}` : isOfferAvailable(offer) ? <>Valid until {formatDateTime(offer.expiryDate)}<OfferExpiryCountdown expiryDate={offer.expiryDate} /></> : offer.status === "inactive" ? "Offer deactivated by shop" : `Starts ${formatDateTime(offer.startDate)}`}</span>
                              {isOfferAvailable(offer) && (activatedOfferIds.has(offer._id) ? <button type="button" onClick={() => void generateOfferQr(offer)} className="inline-flex shrink-0 items-center gap-2 rounded-full bg-gradient-to-r from-[#c04db5] to-[#9139b2] px-4 py-2 text-xs font-bold text-white"><QrCode size={15} />Get offer QR</button> : <button type="button" onClick={() => void activateOffer(offer)} className="inline-flex shrink-0 items-center gap-2 rounded-full bg-gradient-to-r from-[#c04db5] to-[#9139b2] px-4 py-2 text-xs font-bold text-white"><Check size={15} />Activate offer</button>)}
                            </div>
                          </div>
                        )) : <div className="rounded-xl bg-[#fff5fb] p-5 text-center text-sm text-[#897b8e]">This shop has no offers listed.</div>}
                      </div>
                    )}
                  </div>
                </>
              )}
            </div>
          </div>
        )}
      </div>
    </CustomerLayout>
  );
}

export default ExploreShops;
