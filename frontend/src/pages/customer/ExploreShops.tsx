
import { useMemo, useState } from "react";
import {
  Search,
  MapPin,
  Gift,
  Store,
  SlidersHorizontal,
  ArrowRight,
  GlassWater,
  CakeSlice,
  Coffee,
  Flower2,
  ShoppingBag,
  Sprout,
  Navigation,
  ChevronDown,
  LoaderCircle,
  Check,
  ArrowLeft,
} from "lucide-react";
import CustomerLayout from "../../pages/customer/CustomerLayout";

const shopData = [
  {
    id: 1,
    name: "Fresh Juice Corner",
    category: "Food & Beverages",
    offer: "Buy 5 juices, get 1 free",
    description: "Fresh juices and healthy drinks made daily.",
    validity: "Valid until 31 December 2026",
    location: "Chennai",
    icon: GlassWater,
    color: "from-pink-100 to-rose-100",
    status: "Active",
  },
  {
    id: 2,
    name: "Sweet Treats Bakery",
    category: "Bakery",
    offer: "Buy 6 pastries, get 1 free",
    description: "Delicious cakes, pastries and baked treats.",
    validity: "Valid until 25 December 2026",
    location: "Chennai",
    icon: CakeSlice,
    color: "from-purple-100 to-violet-100",
    status: "Active",
  },
  {
    id: 3,
    name: "Daily Brew Cafe",
    category: "Cafe",
    offer: "Earn double stamps today",
    description: "Your favourite coffee and cafe experience.",
    validity: "Valid until 20 December 2026",
    location: "Chennai",
    icon: Coffee,
    color: "from-orange-100 to-amber-100",
    status: "Active",
  },
  {
    id: 4,
    name: "Bloom Beauty Studio",
    category: "Beauty & Wellness",
    offer: "Get a free service after 5 visits",
    description: "Beauty and self-care services for everyone.",
    validity: "Valid until 31 January 2027",
    location: "Chennai",
    icon: Flower2,
    color: "from-fuchsia-100 to-pink-100",
    status: "Active",
  },
  {
    id: 5,
    name: "Urban Fashion",
    category: "Fashion",
    offer: "Earn rewards on every purchase",
    description: "Discover everyday fashion and accessories.",
    validity: "Valid until 15 January 2027",
    location: "Chennai",
    icon: ShoppingBag,
    color: "from-blue-100 to-indigo-100",
    status: "Active",
  },
  {
    id: 6,
    name: "Green Leaf Organics",
    category: "Food & Beverages",
    offer: "Buy 4 products, get 1 free",
    description: "Fresh organic products for a healthier lifestyle.",
    validity: "Valid until 10 January 2027",
    location: "Chennai",
    icon: Sprout,
    color: "from-green-100 to-emerald-100",
    status: "Active",
  },
];

const categories = [
  "All",
  "Food & Beverages",
  "Bakery",
  "Cafe",
  "Beauty & Wellness",
  "Fashion",
];

const availableLocations = [
  "Chennai",
  "Bengaluru",
  "Hyderabad",
  "Mumbai",
  "Delhi",
  "Coimbatore",
  "Pune",
];

export function ExploreShops() {
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All");

  const [selectedShop, setSelectedShop] = useState<
    (typeof shopData)[number] | null
  >(null);

  const [selectedLocation, setSelectedLocation] = useState("Chennai");

  const [locationStatus, setLocationStatus] = useState<
    "idle" | "loading" | "detected" | "manual" | "error"
  >("idle");

  const [locationMessage, setLocationMessage] = useState("");
  const [isLocationOpen, setIsLocationOpen] = useState(false);

  const closeOfferModal = () => {
    setSelectedShop(null);
  };

  const filteredShops = useMemo(() => {
    return shopData.filter((shop) => {
      const matchesSearch =
        shop.name.toLowerCase().includes(search.toLowerCase()) ||
        shop.category.toLowerCase().includes(search.toLowerCase());

      const matchesCategory =
        category === "All" || shop.category === category;

      const matchesLocation =
        shop.location.toLowerCase() === selectedLocation.toLowerCase();

      return matchesSearch && matchesCategory && matchesLocation;
    });
  }, [search, category, selectedLocation]);

  const detectLocation = () => {
    if (!navigator.geolocation) {
      setLocationStatus("error");
      setLocationMessage(
        "Location detection is not supported by your browser. Please select your city."
      );
      return;
    }

    setLocationStatus("loading");
    setLocationMessage("Detecting your location...");

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        try {
          const { latitude, longitude } = position.coords;

          const response = await fetch(
            `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${latitude}&lon=${longitude}`
          );

          if (!response.ok) {
            throw new Error("Unable to identify your city.");
          }

          const data = await response.json();
          const address = data.address || {};

          const detectedCity =
            address.city ||
            address.town ||
            address.municipality ||
            address.village ||
            address.county;

          if (!detectedCity) {
            throw new Error("Could not identify your city.");
          }

          const matchingCity = availableLocations.find(
            (city) =>
              city.toLowerCase() === detectedCity.toLowerCase()
          );

          if (matchingCity) {
            setSelectedLocation(matchingCity);
            setLocationStatus("detected");
            setLocationMessage(
              `Showing shops near ${matchingCity}.`
            );
          } else {
            setSelectedLocation(detectedCity);
            setLocationStatus("detected");
            setLocationMessage(
              `Your detected location is ${detectedCity}.`
            );
          }

          setIsLocationOpen(false);
        } catch {
          setLocationStatus("error");
          setLocationMessage(
            "We couldn't identify your city. Please select it manually."
          );
        }
      },
      (error) => {
        setLocationStatus("error");

        if (error.code === error.PERMISSION_DENIED) {
          setLocationMessage(
            "Location permission denied. Please select your city manually."
          );
        } else if (error.code === error.POSITION_UNAVAILABLE) {
          setLocationMessage(
            "Your location is currently unavailable. Please select your city."
          );
        } else {
          setLocationMessage(
            "Location detection timed out. Please select your city manually."
          );
        }
      },
      {
        enableHighAccuracy: false,
        timeout: 10000,
        maximumAge: 300000,
      }
    );
  };

  const handleManualLocation = (city: string) => {
    setSelectedLocation(city);
    setLocationStatus("manual");
    setLocationMessage(`Showing shops in ${city}.`);
    setIsLocationOpen(false);
  };

  return (
    <CustomerLayout>
      <div className="min-h-screen bg-[#fff8fd] px-5 py-7 sm:px-8 lg:px-10">
        <div className="mx-auto max-w-[1400px]">
          {/* HEADER */}
          <div>
            <p className="text-sm font-bold uppercase tracking-widest text-[#a044b0]">
              Discover & Earn
            </p>

            <h1 className="mt-2 text-3xl font-bold text-[#32183f] sm:text-4xl">
              Explore Shops
            </h1>

            <p className="mt-3 max-w-2xl text-sm leading-6 text-[#897b8e] sm:text-base">
              Discover participating shops, explore exclusive offers,
              and start collecting loyalty rewards wherever you shop.
            </p>
          </div>

          {/* SEARCH AND LOCATION */}
          <div className="mt-8 flex flex-col gap-4 md:flex-row">
            {/* SEARCH */}
            <div className="relative flex-1">
              <Search
                size={19}
                className="absolute left-4 top-1/2 -translate-y-1/2 text-[#a99baa]"
              />

              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search shops or categories..."
                className="w-full rounded-2xl border border-[#ead9ed] bg-white py-4 pl-12 pr-4 text-sm outline-none transition focus:border-[#bd75c9] focus:ring-2 focus:ring-[#f5e5f7]"
              />
            </div>

            {/* CUSTOM LOCATION DROPDOWN */}
            <div className="relative flex min-w-[275px] items-center gap-2 rounded-2xl border border-[#ead9ed] bg-white p-2 shadow-sm transition hover:border-[#d9b5df]">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#f8eafa] text-[#a044b0]">
                <MapPin size={19} />
              </div>

              <div className="relative min-w-0 flex-1">
                <button
                  type="button"
                  onClick={() => setIsLocationOpen((open) => !open)}
                  aria-expanded={isLocationOpen}
                  aria-label="Choose your city"
                  className="flex w-full items-center justify-between gap-2 rounded-xl px-2 py-2 text-left outline-none transition hover:bg-[#fff8fd]"
                >
                  <span className="min-w-0">
                    <span className="block text-[10px] font-semibold uppercase tracking-wider text-[#a99baa]">
                      Your location
                    </span>

                    <span className="mt-0.5 block truncate text-sm font-bold text-[#51245f]">
                      {selectedLocation}
                    </span>
                  </span>

                  <ChevronDown
                    size={17}
                    className={`shrink-0 text-[#a044b0] transition-transform duration-200 ${
                      isLocationOpen ? "rotate-180" : ""
                    }`}
                  />
                </button>

                {/* DROPDOWN MENU */}
                {isLocationOpen && (
                  <>
                    <button
                      type="button"
                      aria-label="Close location dropdown"
                      className="fixed inset-0 z-30 cursor-default"
                      onClick={() => setIsLocationOpen(false)}
                    />

                    <div className="absolute left-0 top-full z-40 mt-3 w-[240px] overflow-hidden rounded-2xl border border-[#f0e1f1] bg-white p-2 shadow-[0_12px_35px_rgba(80,35,90,0.14)]">
                      <div className="px-3 pb-2 pt-2">
                        <p className="text-[10px] font-bold uppercase tracking-widest text-[#a99baa]">
                          Select your city
                        </p>

                        <p className="mt-1 text-xs text-[#897b8e]">
                          Find participating shops near you
                        </p>
                      </div>

                      <div className="max-h-[260px] space-y-1 overflow-y-auto">
                        {availableLocations.map((city) => {
                          const isSelected =
                            selectedLocation.toLowerCase() ===
                            city.toLowerCase();

                          return (
                            <button
                              key={city}
                              type="button"
                              onClick={() => handleManualLocation(city)}
                              className={`flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-sm transition ${
                                isSelected
                                  ? "bg-[#f8eafa] font-bold text-[#963ca5]"
                                  : "text-[#65566d] hover:bg-[#fff6fc] hover:text-[#963ca5]"
                              }`}
                            >
                              <span className="flex items-center gap-3">
                                <MapPin
                                  size={16}
                                  className={
                                    isSelected
                                      ? "text-[#a044b0]"
                                      : "text-[#b6a6ba]"
                                  }
                                />
                                {city}
                              </span>

                              {isSelected && (
                                <Check
                                  size={17}
                                  className="text-[#963ca5]"
                                />
                              )}
                            </button>
                          );
                        })}
                      </div>

                      <div className="mt-2 border-t border-[#f2e8f3] px-2 pt-2">
                        <p className="px-2 py-1 text-[10px] text-[#a99baa]">
                          You can also detect your current location.
                        </p>
                      </div>
                    </div>
                  </>
                )}
              </div>

              {/* DETECT LOCATION */}
              <button
                type="button"
                onClick={detectLocation}
                disabled={locationStatus === "loading"}
                title="Use my current location"
                className="flex shrink-0 items-center gap-1.5 rounded-xl bg-[#f8eafa] px-3 py-3 text-xs font-bold text-[#963ca5] transition hover:bg-[#f1dcf5] disabled:cursor-not-allowed disabled:opacity-60"
              >
                {locationStatus === "loading" ? (
                  <LoaderCircle size={15} className="animate-spin" />
                ) : (
                  <Navigation size={15} />
                )}

                <span>
                  {locationStatus === "loading" ? "Locating" : "Detect"}
                </span>
              </button>
            </div>
          </div>

          {/* LOCATION MESSAGE */}
          {locationMessage && (
            <div
              className={`mt-3 flex items-center gap-2 text-xs ${
                locationStatus === "error"
                  ? "text-amber-700"
                  : "text-[#963ca5]"
              }`}
            >
              <MapPin size={14} />
              {locationMessage}
            </div>
          )}

          {/* CATEGORIES */}
          <div className="mt-7">
            <div className="mb-3 flex items-center gap-2 text-sm font-bold text-[#65566d]">
              <SlidersHorizontal size={17} />
              Filter by category
            </div>

            <div className="flex flex-wrap gap-2">
              {categories.map((item) => (
                <button
                  key={item}
                  onClick={() => setCategory(item)}
                  className={`rounded-full px-5 py-2.5 text-sm font-semibold transition ${
                    category === item
                      ? "bg-gradient-to-r from-[#c04db5] to-[#9139b2] text-white shadow-md"
                      : "border border-[#ead9ed] bg-white text-[#78677f] hover:bg-[#f9effa]"
                  }`}
                >
                  {item}
                </button>
              ))}
            </div>
          </div>

          {/* RESULT COUNT */}
          <div className="mb-5 mt-9 flex items-center justify-between">
            <div>
              <h2 className="text-xl font-bold text-[#32183f]">
                Participating Shops
              </h2>

              <p className="mt-1 text-sm text-[#897b8e]">
                {filteredShops.length} shops found in {selectedLocation}
              </p>
            </div>
          </div>

          {/* SHOP CARDS */}
          {filteredShops.length > 0 ? (
            <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
              {filteredShops.map((shop) => {
                const ShopIcon = shop.icon;

                return (
                  <div
                    key={shop.id}
                    role="button"
                    tabIndex={0}
                    aria-label={`View offer from ${shop.name}`}
                    onClick={() => setSelectedShop(shop)}
                    onKeyDown={(event) => {
                      if (event.key === "Enter" || event.key === " ") {
                        event.preventDefault();
                        setSelectedShop(shop);
                      }
                    }}
                    className="cursor-pointer overflow-hidden rounded-[24px] border border-[#f0e1f1] bg-white shadow-sm transition hover:-translate-y-1 hover:shadow-lg focus:outline-none focus:ring-2 focus:ring-[#bd75c9] focus:ring-offset-2"
                  >
                    <div
                      className={`relative flex h-40 items-center justify-center bg-gradient-to-br ${shop.color}`}
                    >
                      <ShopIcon
                        size={64}
                        strokeWidth={1.5}
                        className="text-[#963ca5]"
                      />

                      <span className="absolute right-4 top-4 rounded-full bg-white/90 px-3 py-1.5 text-xs font-bold text-[#8a399b]">
                        {shop.status}
                      </span>
                    </div>

                    <div className="p-5">
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <h3 className="text-lg font-bold text-[#32183f]">
                            {shop.name}
                          </h3>

                          <p className="mt-1 text-xs text-[#897b8e]">
                            {shop.category}
                          </p>
                        </div>

                        <Store
                          size={20}
                          className="shrink-0 text-[#a044b0]"
                        />
                      </div>

                      <p className="mt-3 text-sm leading-5 text-[#897b8e]">
                        {shop.description}
                      </p>

                      <div className="mt-4 rounded-xl bg-[#fff3fa] p-4">
                        <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-[#a044b0]">
                          <Gift size={16} />
                          Active Offer
                        </div>

                        <p className="mt-2 text-sm font-bold text-[#51245f]">
                          {shop.offer}
                        </p>

                        <p className="mt-2 text-xs text-[#a18da6]">
                          {shop.validity}
                        </p>
                      </div>

                      <div className="mt-5 flex gap-2">
                        <button
                          onClick={() => setSelectedShop(shop)}
                          className="flex flex-1 items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#c04db5] to-[#9139b2] py-3 text-sm font-bold text-white transition hover:opacity-90"
                        >
                          View Offer
                          <ArrowRight size={16} />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="rounded-2xl border border-dashed border-[#dfc9e3] bg-white px-5 py-16 text-center">
              <Store className="mx-auto text-[#bd8ac7]" size={38} />

              <h3 className="mt-4 text-lg font-bold text-[#51245f]">
                No shops found
              </h3>

              <p className="mt-2 text-sm text-[#897b8e]">
                There are currently no registered shops in {selectedLocation}.
                Try selecting another city.
              </p>

              <button
                onClick={() => {
                  setSearch("");
                  setCategory("All");
                  setSelectedLocation("Chennai");
                  setLocationStatus("manual");
                  setLocationMessage("Showing shops in Chennai.");
                }}
                className="mt-5 font-bold text-[#963ca5]"
              >
                Show Chennai shops
              </button>
            </div>
          )}
        </div>

        {/* OFFER DETAILS MODAL */}
        {selectedShop && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-[#24152d]/60 p-4 backdrop-blur-sm"
            onClick={closeOfferModal}
          >
            <div
              role="dialog"
              aria-modal="true"
              aria-labelledby="offer-modal-title"
              className="relative w-full max-w-[430px] overflow-hidden rounded-[26px] bg-white shadow-2xl"
              onClick={(event) => event.stopPropagation()}
            >
              {/* MODAL HEADER */}
              <div
                className={`relative flex h-36 items-center justify-center bg-gradient-to-br ${selectedShop.color}`}
              >
                {/* BACK BUTTON */}
                <button
                  type="button"
                  onClick={closeOfferModal}
                  aria-label="Go back to Explore Shops"
                  className="absolute left-4 top-4 flex h-10 w-10 items-center justify-center rounded-full border border-white/60 bg-white/90 text-[#963ca5] shadow-sm transition hover:scale-105 hover:bg-white"
                >
                  <ArrowLeft size={20} strokeWidth={2.2} />
                </button>

                {(() => {
                  const SelectedShopIcon = selectedShop.icon;

                  return (
                    <SelectedShopIcon
                      size={60}
                      strokeWidth={1.5}
                      className="text-[#963ca5]"
                    />
                  );
                })()}
              </div>

              {/* MODAL CONTENT */}
              <div className="p-6">
                <p className="text-xs font-bold uppercase tracking-widest text-[#a044b0]">
                  Shop Offer
                </p>

                <h2
                  id="offer-modal-title"
                  className="mt-2 text-2xl font-bold text-[#32183f]"
                >
                  {selectedShop.name}
                </h2>

                <p className="mt-2 text-sm text-[#897b8e]">
                  {selectedShop.description}
                </p>

                <div className="mt-5 rounded-xl bg-[#fff3fa] p-4">
                  <p className="text-xs font-bold text-[#a044b0]">
                    OFFER DETAILS
                  </p>

                  <p className="mt-2 font-bold text-[#51245f]">
                    {selectedShop.offer}
                  </p>

                  <p className="mt-2 text-xs text-[#897b8e]">
                    {selectedShop.validity}
                  </p>
                </div>

                <div className="mt-4 flex items-center gap-2 text-sm text-[#897b8e]">
                  <MapPin size={17} className="text-[#a044b0]" />
                  {selectedShop.location}
                </div>

                <button
                  type="button"
                  onClick={closeOfferModal}
                  className="mt-6 w-full rounded-full bg-gradient-to-r from-[#c04db5] to-[#9139b2] py-3 font-bold text-white transition hover:opacity-90"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </CustomerLayout>
  );
}

export default ExploreShops;
