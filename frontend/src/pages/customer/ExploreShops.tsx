
import { useMemo, useState } from "react";
import {
  Search,
  MapPin,
  Gift,
  Store,
  SlidersHorizontal,
  ArrowRight,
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
    icon: "🥤",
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
    icon: "🧁",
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
    icon: "☕",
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
    icon: "🌸",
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
    icon: "🛍️",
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
    icon: "🌿",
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

export function ExploreShops() {
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All");
  const [selectedShop, setSelectedShop] = useState<
    (typeof shopData)[number] | null
  >(null);

  const filteredShops = useMemo(() => {
    return shopData.filter((shop) => {
      const matchesSearch =
        shop.name.toLowerCase().includes(search.toLowerCase()) ||
        shop.category.toLowerCase().includes(search.toLowerCase());

      const matchesCategory =
        category === "All" || shop.category === category;

      return matchesSearch && matchesCategory;
    });
  }, [search, category]);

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

          {/* SEARCH */}
          <div className="mt-8 flex flex-col gap-4 md:flex-row">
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

            <div className="flex items-center gap-2 rounded-2xl border border-[#ead9ed] bg-white px-4 py-3 text-sm text-[#78677f]">
              <MapPin size={18} className="text-[#a044b0]" />
              Chennai
            </div>
          </div>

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
                {filteredShops.length} shops found
              </p>
            </div>
          </div>

          {/* SHOP CARDS */}
          {filteredShops.length > 0 ? (
            <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
              {filteredShops.map((shop) => (
                <div
                  key={shop.id}
                  className="overflow-hidden rounded-[24px] border border-[#f0e1f1] bg-white shadow-sm transition hover:-translate-y-1 hover:shadow-lg"
                >
                  <div
                    className={`relative flex h-40 items-center justify-center bg-gradient-to-br ${shop.color}`}
                  >
                    <span className="text-7xl">{shop.icon}</span>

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
              ))}
            </div>
          ) : (
            <div className="rounded-2xl border border-dashed border-[#dfc9e3] bg-white px-5 py-16 text-center">
              <Store className="mx-auto text-[#bd8ac7]" size={38} />

              <h3 className="mt-4 text-lg font-bold text-[#51245f]">
                No shops found
              </h3>

              <p className="mt-2 text-sm text-[#897b8e]">
                Try another shop name or category.
              </p>

              <button
                onClick={() => {
                  setSearch("");
                  setCategory("All");
                }}
                className="mt-5 font-bold text-[#963ca5]"
              >
                Clear filters
              </button>
            </div>
          )}
        </div>

        {/* OFFER DETAILS MODAL */}
        {selectedShop && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#24152d]/60 p-4 backdrop-blur-sm">
            <div className="w-full max-w-[430px] overflow-hidden rounded-[26px] bg-white shadow-2xl">
              <div
                className={`flex h-36 items-center justify-center bg-gradient-to-br ${selectedShop.color}`}
              >
                <span className="text-6xl">{selectedShop.icon}</span>
              </div>

              <div className="p-6">
                <p className="text-xs font-bold uppercase tracking-widest text-[#a044b0]">
                  Shop Offer
                </p>

                <h2 className="mt-2 text-2xl font-bold text-[#32183f]">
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
                  onClick={() => setSelectedShop(null)}
                  className="mt-6 w-full rounded-full bg-gradient-to-r from-[#c04db5] to-[#9139b2] py-3 font-bold text-white"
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
