
import { useState } from "react";
import {
  Gift,
  Clock,
  CheckCircle2,
  CreditCard,
} from "lucide-react";
import CustomerLayout from "../../pages/customer/CustomerLayout";

const cards = [
  {
    id: 1,
    shop: "Fresh Juice Corner",
    offer: "Buy 5 juices, get 1 free",
    stamps: 3,
    total: 5,
    expiry: "31 Dec 2026",
    icon: "🥤",
    color: "from-pink-400 to-rose-400",
  },
  {
    id: 2,
    shop: "Sweet Treats Bakery",
    offer: "Buy 6 pastries, get 1 free",
    stamps: 6,
    total: 6,
    expiry: "25 Dec 2026",
    icon: "🧁",
    color: "from-purple-400 to-violet-400",
  },
  {
    id: 3,
    shop: "Daily Brew Cafe",
    offer: "Buy 8 coffees, get 1 free",
    stamps: 2,
    total: 8,
    expiry: "20 Dec 2026",
    icon: "☕",
    color: "from-orange-300 to-amber-400",
  },
];

export function MyLoyaltyCards() {
  const [filter, setFilter] = useState("All");

  const filteredCards = cards.filter((card) => {
    if (filter === "Completed") return card.stamps >= card.total;
    if (filter === "In Progress") return card.stamps < card.total;
    return true;
  });

  return (
    <CustomerLayout>
      <div className="min-h-screen bg-[#fff8fd] p-5 sm:p-8">
        <div className="mx-auto max-w-[1400px]">
          <p className="text-sm font-bold uppercase tracking-widest text-[#a044b0]">
            Your Collection
          </p>

          <h1 className="mt-2 text-3xl font-bold text-[#32183f]">
            My Loyalty Cards
          </h1>

          <p className="mt-2 text-sm text-[#897b8e]">
            Keep track of your stamps and rewards from every shop.
          </p>

          {/* STATISTICS */}
          <div className="mt-7 grid gap-4 sm:grid-cols-3">
            {[
              {
                label: "Total Cards",
                value: cards.length,
                icon: CreditCard,
              },
              {
                label: "In Progress",
                value: cards.filter((c) => c.stamps < c.total).length,
                icon: Clock,
              },
              {
                label: "Completed",
                value: cards.filter((c) => c.stamps >= c.total).length,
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
          <div className="mt-9 flex flex-wrap gap-2">
            {["All", "In Progress", "Completed"].map((item) => (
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

          {/* LOYALTY CARDS */}
          <div className="mt-6 grid gap-5 md:grid-cols-2 xl:grid-cols-3">
            {filteredCards.map((card) => {
              const completed = card.stamps >= card.total;

              return (
                <div
                  key={card.id}
                  className="overflow-hidden rounded-2xl border border-[#f1e1f2] bg-white shadow-sm"
                >
                  <div
                    className={`bg-gradient-to-r ${card.color} p-5 text-white`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-4xl">{card.icon}</span>

                      <span className="rounded-full bg-white/25 px-3 py-1 text-xs font-bold">
                        {completed ? "Completed" : "In Progress"}
                      </span>
                    </div>

                    <h2 className="mt-5 text-xl font-bold">{card.shop}</h2>

                    <p className="mt-1 text-sm text-white/90">
                      {card.offer}
                    </p>
                  </div>

                  <div className="p-5">
                    <div className="flex justify-between text-sm">
                      <span className="font-semibold">Stamp progress</span>

                      <span className="font-bold text-[#963ca5]">
                        {card.stamps}/{card.total}
                      </span>
                    </div>

                    <div className="mt-4 flex gap-2">
                      {Array.from({ length: card.total }).map((_, index) => (
                        <div
                          key={index}
                          className={`flex h-9 flex-1 items-center justify-center rounded-lg ${
                            index < card.stamps
                              ? "bg-[#f2d9f5] text-[#963ca5]"
                              : "border border-dashed border-[#dfcfe3] text-[#d2c3d7]"
                          }`}
                        >
                          {index < card.stamps ? (
                            <Gift size={17} />
                          ) : (
                            index + 1
                          )}
                        </div>
                      ))}
                    </div>

                    <div className="mt-5 flex items-center justify-between text-xs text-[#897b8e]">
                      <span className="flex items-center gap-1">
                        <Clock size={14} />
                        Expires: {card.expiry}
                      </span>

                      {completed && (
                        <span className="flex items-center gap-1 font-bold text-green-600">
                          <CheckCircle2 size={14} />
                          Reward unlocked
                        </span>
                      )}
                    </div>

                    {completed && (
                      <div className="mt-4 rounded-xl bg-[#f2fbf4] p-3 text-center text-sm font-semibold text-green-700">
                        <Gift className="mr-2 inline" size={17} />
                        Your reward is ready to redeem!
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {filteredCards.length === 0 && (
            <div className="mt-8 rounded-2xl bg-white p-12 text-center text-[#897b8e]">
              No loyalty cards in this category.
            </div>
          )}
        </div>
      </div>
    </CustomerLayout>
  );
}

export default MyLoyaltyCards;
