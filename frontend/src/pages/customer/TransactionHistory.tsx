
import { useEffect, useMemo, useState } from "react";
import {
  Search,
  History,
  Gift,
  Store,
  GlassWater,
  Undo2,
  LoaderCircle,
  RefreshCw,
} from "lucide-react";
import CustomerLayout from "../../pages/customer/CustomerLayout";
import { api, apiError } from "../../services/api";

type Transaction = {
  _id: string;
  transactionId: string;
  type: "stamp" | "redemption" | "adjustment";
  status: "completed" | "rejected";
  stampsEarned: number;
  reason?: string;
  createdAt: string;
  shopId?: {
    _id?: string;
    name?: string;
    category?: string;
  } | string;
  offerId?: {
    title?: string;
  } | string;
};

type HistoryResponse = {
  items: Transaction[];
  total: number;
  page: number;
  limit: number;
  pages: number;
};

const getShopName = (shop: Transaction["shopId"]) => {
  if (shop && typeof shop === "object") {
    return shop.name || "Shop";
  }
  return "Shop";
};

const getTransactionDetails = (transaction: Transaction) => {
  switch (transaction.type) {
    case "stamp":
      return {
        label: "Stamp Earned",
        description:
          transaction.stampsEarned > 0
            ? `${transaction.stampsEarned} loyalty stamp${
                transaction.stampsEarned > 1 ? "s" : ""
              } earned`
            : "Loyalty stamp activity",
        icon: GlassWater,
      };

    case "redemption":
      return {
        label: "Reward Redeemed",
        description: "Reward redeemed",
        icon: Gift,
      };

    case "adjustment":
      return {
        label: "Adjustment",
        description: transaction.reason || "Loyalty stamp adjustment",
        icon: Undo2,
      };
  }
};

const formatDate = (value: string) => {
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

const formatTime = (value: string) => {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "";
  }

  return date.toLocaleTimeString("en-IN", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  });
};

export function TransactionHistory() {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [totalActivities, setTotalActivities] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [search, setSearch] = useState("");
  const [type, setType] = useState("All");
  const [status, setStatus] = useState("All");

  const fetchTransactions = async () => {
    try {
      setLoading(true);
      setError("");

      const firstResponse = await api.get("/loyalty/history", {
        params: { page: 1, limit: 100 },
      });

      const firstPage: HistoryResponse = firstResponse.data.data;

      let allTransactions = [...firstPage.items];

      // Fetch remaining pages if there are more than 100 records.
      for (let page = 2; page <= firstPage.pages; page++) {
        const response = await api.get("/loyalty/history", {
          params: { page, limit: 100 },
        });

        const pageData: HistoryResponse = response.data.data;
        allTransactions = [...allTransactions, ...pageData.items];
      }

      setTransactions(allTransactions);
      setTotalActivities(firstPage.total);
    } catch (err) {
      setError(apiError(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void fetchTransactions();
  }, []);

  const filtered = useMemo(() => {
    return transactions.filter((transaction) => {
      const details = getTransactionDetails(transaction);
      const shopName = getShopName(transaction.shopId);

      const matchesSearch =
        shopName.toLowerCase().includes(search.toLowerCase()) ||
        transaction.transactionId.toLowerCase().includes(search.toLowerCase()) ||
        details.description.toLowerCase().includes(search.toLowerCase());

      const matchesType =
        type === "All" || details.label === type;

      const displayStatus =
        transaction.status === "completed" ? "Completed" : "Rejected";

      const matchesStatus =
        status === "All" || displayStatus === status;

      return matchesSearch && matchesType && matchesStatus;
    });
  }, [transactions, search, type, status]);

  const stampCount = transactions
    .filter(
      (transaction) =>
        transaction.type === "stamp" &&
        transaction.status === "completed"
    )
    .reduce(
      (total, transaction) => total + transaction.stampsEarned,
      0
    );

  const redeemedCount = transactions.filter(
    (transaction) =>
      transaction.type === "redemption" &&
      transaction.status === "completed"
  ).length;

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

          {/* STATISTICS */}
          <div className="mt-7 grid gap-4 sm:grid-cols-3">
            {[
              {
                label: "Total Activities",
                value: totalActivities,
                icon: History,
              },
              {
                label: "Stamps Earned",
                value: stampCount,
                icon: Gift,
              },
              {
                label: "Rewards Redeemed",
                value: redeemedCount,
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
                <option value="Adjustment">Adjustment</option>
              </select>

              <select
                value={status}
                onChange={(e) => setStatus(e.target.value)}
                className="rounded-xl border border-[#ead9ed] bg-white px-4 py-3 text-sm text-[#65566d] outline-none"
              >
                <option value="All">All statuses</option>
                <option value="Completed">Completed</option>
                <option value="Rejected">Rejected</option>
              </select>
            </div>
          </div>

          {/* TRANSACTION LIST */}
          <div className="mt-6 overflow-hidden rounded-2xl border border-[#f1e1f2] bg-white">
            <div className="border-b border-[#f1e1f2] p-5">
              <h2 className="font-bold text-[#32183f]">
                All Transactions
              </h2>

              <p className="mt-1 text-xs text-[#897b8e]">
                {loading
                  ? "Loading activities..."
                  : `${filtered.length} activities found`}
              </p>
            </div>

            {loading ? (
              <div className="flex items-center justify-center gap-3 p-12 text-sm text-[#897b8e]">
                <LoaderCircle
                  size={20}
                  className="animate-spin text-[#963ca5]"
                />
                Loading your transactions...
              </div>
            ) : error ? (
              <div className="p-12 text-center">
                <p className="text-sm text-red-600">{error}</p>

                <button
                  onClick={() => void fetchTransactions()}
                  className="mt-4 inline-flex items-center gap-2 rounded-full bg-[#963ca5] px-5 py-2.5 text-sm font-semibold text-white"
                >
                  <RefreshCw size={15} />
                  Try again
                </button>
              </div>
            ) : (
              <div className="divide-y divide-[#f3eaf4]">
                {filtered.map((transaction) => {
                  const details = getTransactionDetails(transaction);
                  const Icon = details.icon;

                  const displayStatus =
                    transaction.status === "completed"
                      ? "Completed"
                      : "Rejected";

                  return (
                    <div
                      key={transaction._id}
                      className="flex flex-col gap-4 p-5 transition hover:bg-[#fffaff] sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div className="flex items-center gap-4">
                        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#f9eafa] text-[#963ca5]">
                          <Icon size={23} strokeWidth={1.8} />
                        </div>

                        <div>
                          <h3 className="text-sm font-bold text-[#32183f]">
                            {details.description}
                          </h3>

                          <p className="mt-1 text-xs text-[#897b8e]">
                            {getShopName(transaction.shopId)} ·{" "}
                            {transaction.transactionId}
                          </p>

                          <p className="mt-1 text-xs text-[#a99baa]">
                            {formatDate(transaction.createdAt)} at{" "}
                            {formatTime(transaction.createdAt)}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-3 sm:justify-end">
                        <span className="rounded-full bg-[#f8eafa] px-3 py-1.5 text-xs font-semibold text-[#8735a5]">
                          {details.label}
                        </span>

                        <span
                          className={`rounded-full px-3 py-1.5 text-xs font-bold ${
                            displayStatus === "Completed"
                              ? "bg-green-50 text-green-700"
                              : "bg-red-50 text-red-700"
                          }`}
                        >
                          {displayStatus}
                        </span>
                      </div>
                    </div>
                  );
                })}

                {filtered.length === 0 && (
                  <div className="p-12 text-center text-sm text-[#897b8e]">
                    No transactions match your filters.
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </CustomerLayout>
  );
}

export default TransactionHistory;
