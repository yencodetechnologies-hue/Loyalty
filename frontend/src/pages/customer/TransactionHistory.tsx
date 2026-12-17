
import { useMemo, useState } from "react";
import {
  Search,
  History,
  Gift,
  Store,
} from "lucide-react";
import CustomerLayout from "../../pages/customer/CustomerLayout";

const transactions = [
  { id: "TXN-1001", shop: "Fresh Juice Corner", description: "Loyalty stamp earned", type: "Stamp Earned", date: "17 Dec 2026", time: "10:30 AM", status: "Completed", icon: "🥤" },
  { id: "TXN-1002", shop: "Sweet Treats Bakery", description: "Loyalty stamp earned", type: "Stamp Earned", date: "16 Dec 2026", time: "04:15 PM", status: "Completed", icon: "🧁" },
  { id: "TXN-1003", shop: "Sweet Treats Bakery", description: "Free pastry reward claimed", type: "Reward Redeemed", date: "15 Dec 2026", time: "02:00 PM", status: "Completed", icon: "🎁" },
  { id: "TXN-1004", shop: "Daily Brew Cafe", description: "Purchase verification awaiting confirmation", type: "Stamp Earned", date: "14 Dec 2026", time: "11:45 AM", status: "Pending", icon: "☕" },
  { id: "TXN-1005", shop: "Fresh Juice Corner", description: "Previous stamp entry reversed", type: "Reversal", date: "12 Dec 2026", time: "01:20 PM", status: "Reversed", icon: "↩️" },
];

export function TransactionHistory() {
  const [search, setSearch] = useState("");
  const [type, setType] = useState("All");
  const [status, setStatus] = useState("All");

  const filtered = useMemo(
    () =>
      transactions.filter((transaction) => {
        const matchesSearch =
          transaction.shop.toLowerCase().includes(search.toLowerCase()) ||
          transaction.id.toLowerCase().includes(search.toLowerCase()) ||
          transaction.description.toLowerCase().includes(search.toLowerCase());

        const matchesType = type === "All" || transaction.type === type;
        const matchesStatus = status === "All" || transaction.status === status;

        return matchesSearch && matchesType && matchesStatus;
      }),
    [search, type, status]
  );

  return (
    <CustomerLayout>
      <div className="min-h-screen bg-[#fff8fd] p-5 sm:p-8">
        <div className="mx-auto max-w-[1350px]">
          <p className="text-sm font-bold uppercase tracking-widest text-[#a044b0]">
            Your Activity
          </p>

          <h1 className="mt-2 text-3xl font-bold text-[#32183f]">
            Transaction History
          </h1>

          <p className="mt-2 text-sm text-[#897b8e]">
            Review your loyalty stamps, rewards and shop activity.
          </p>

          <div className="mt-7 grid gap-4 sm:grid-cols-3">
            {[
              {
                label: "Total Activities",
                value: transactions.length,
                icon: History,
              },
              {
                label: "Stamps Earned",
                value: transactions.filter(
                  (t) => t.type === "Stamp Earned" && t.status === "Completed"
                ).length,
                icon: Gift,
              },
              {
                label: "Rewards Redeemed",
                value: transactions.filter(
                  (t) => t.type === "Reward Redeemed"
                ).length,
                icon: Store,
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

          <div className="mt-8 rounded-2xl border border-[#f1e1f2] bg-white p-5">
            <div className="grid gap-4 md:grid-cols-3">
              <div className="relative">
                <Search
                  size={18}
                  className="absolute left-4 top-1/2 -translate-y-1/2 text-[#a99baa]"
                />

                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search shop or transaction..."
                  className="w-full rounded-xl border border-[#ead9ed] py-3 pl-11 pr-4 text-sm outline-none focus:border-[#bd75c9]"
                />
              </div>

              <select
                value={type}
                onChange={(e) => setType(e.target.value)}
                className="rounded-xl border border-[#ead9ed] bg-white px-4 py-3 text-sm text-[#65566d] outline-none"
              >
                <option value="All">All transaction types</option>
                <option value="Stamp Earned">Stamp Earned</option>
                <option value="Reward Redeemed">Reward Redeemed</option>
                <option value="Reversal">Reversal</option>
              </select>

              <select
                value={status}
                onChange={(e) => setStatus(e.target.value)}
                className="rounded-xl border border-[#ead9ed] bg-white px-4 py-3 text-sm text-[#65566d] outline-none"
              >
                <option value="All">All statuses</option>
                <option value="Completed">Completed</option>
                <option value="Pending">Pending</option>
                <option value="Reversed">Reversed</option>
              </select>
            </div>
          </div>

          <div className="mt-6 overflow-hidden rounded-2xl border border-[#f1e1f2] bg-white">
            <div className="border-b border-[#f1e1f2] p-5">
              <h2 className="font-bold">All Transactions</h2>
              <p className="mt-1 text-xs text-[#897b8e]">
                {filtered.length} activities found
              </p>
            </div>

            <div className="divide-y divide-[#f3eaf4]">
              {filtered.map((transaction) => (
                <div
                  key={transaction.id}
                  className="flex flex-col gap-4 p-5 transition hover:bg-[#fffaff] sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="flex items-center gap-4">
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#f9eafa] text-2xl">
                      {transaction.icon}
                    </div>

                    <div>
                      <h3 className="text-sm font-bold text-[#32183f]">
                        {transaction.description}
                      </h3>

                      <p className="mt-1 text-xs text-[#897b8e]">
                        {transaction.shop} · {transaction.id}
                      </p>

                      <p className="mt-1 text-xs text-[#a99baa]">
                        {transaction.date} at {transaction.time}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 sm:justify-end">
                    <span className="rounded-full bg-[#f8eafa] px-3 py-1.5 text-xs font-semibold text-[#8735a5]">
                      {transaction.type}
                    </span>

                    <span
                      className={`rounded-full px-3 py-1.5 text-xs font-bold ${
                        transaction.status === "Completed"
                          ? "bg-green-50 text-green-700"
                          : transaction.status === "Pending"
                          ? "bg-amber-50 text-amber-700"
                          : "bg-gray-100 text-gray-600"
                      }`}
                    >
                      {transaction.status}
                    </span>
                  </div>
                </div>
              ))}

              {filtered.length === 0 && (
                <div className="p-12 text-center text-sm text-[#897b8e]">
                  No transactions match your filters.
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </CustomerLayout>
  );
}
