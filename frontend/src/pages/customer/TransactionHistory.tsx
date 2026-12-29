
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
import { SearchField } from "../../components/ui";
import { ShopPageHero } from "../../components/ShopPageHero";
import { ShopPageStats } from "../../components/ShopPageStats";
import { DataPagination } from "../../components/DataPagination";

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
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(50);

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

  useEffect(() => {
    setPage(1);
  }, [search, type, status, pageSize]);

  const pageCount = Math.max(1, Math.ceil(filtered.length / pageSize));
  const visibleTransactions = filtered.slice((page - 1) * pageSize, page * pageSize);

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
      <div className="min-h-screen bg-[#fff8fd]">
        <div className="mx-auto w-full max-w-[1400px]">
          <ShopPageHero title="Transaction History" description="Review your loyalty stamps, rewards and shop activity." />

          {/* STATISTICS */}
          <div className="mt-3"><ShopPageStats label="Transaction history" stats={[
            { label: "Total Activities", value: loading ? "—" : totalActivities, icon: History, tone: "purple" },
            { label: "Stamps Earned", value: loading ? "—" : stampCount, icon: Gift, tone: "pink" },
            { label: "Rewards Redeemed", value: loading ? "—" : redeemedCount, icon: Store, tone: "green" },
          ]} /></div>
          {/* FILTERS */}
          <div className="mt-3 grid gap-2 md:grid-cols-3">
              <div className="relative">
                <SearchField
                  icon={<Search size={15} />}
                  iconClassName="text-[#a99baa]"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search shop or transaction..."
                  className="w-full rounded-[7px] border border-[#ead9ed] py-2 pl-9 pr-3 text-[10px] outline-none focus:border-[#bd75c9]"
                />
              </div>

              <select
                value={type}
                onChange={(e) => setType(e.target.value)}
                className="h-8 rounded-[7px] border border-[#ead9ed] bg-white px-3 text-[10px] text-[#321044] outline-none"
              >
                <option value="All">All transaction types</option>
                <option value="Stamp Earned">Stamp Earned</option>
                <option value="Reward Redeemed">Reward Redeemed</option>
                <option value="Adjustment">Adjustment</option>
              </select>

              <select
                value={status}
                onChange={(e) => setStatus(e.target.value)}
                className="h-8 rounded-[7px] border border-[#ead9ed] bg-white px-3 text-[10px] text-[#321044] outline-none"
              >
                <option value="All">All statuses</option>
                <option value="Completed">Completed</option>
                <option value="Rejected">Rejected</option>
              </select>
          </div>

          {/* TRANSACTION LIST */}
          <div className="mt-3 overflow-hidden rounded-[8px] border border-[#f0d8f4] bg-white shadow-[0_4px_14px_rgba(104,32,128,.06)]">
            <div className="border-b border-[#f4e7f5] px-3 py-2">
              <h2 className="text-xs font-extrabold text-[#321044]">All Transactions</h2>

              <p className="text-[9px] text-[#897b8e]">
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
                {visibleTransactions.map((transaction) => {
                  const details = getTransactionDetails(transaction);
                  const Icon = details.icon;

                  const displayStatus =
                    transaction.status === "completed"
                      ? "Completed"
                      : "Rejected";

                  return (
                    <div
                      key={transaction._id}
                      className="flex flex-col gap-2 px-3 py-2 transition hover:bg-[#fffaff] sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[8px] bg-[#f9eafa] text-[#963ca5]">
                          <Icon size={18} strokeWidth={1.8} />
                        </div>

                        <div>
                          <h3 className="text-[11px] font-extrabold text-[#321044]">
                            {details.description}
                          </h3>

                          <p className="text-[9px] text-[#655574]">
                            {getShopName(transaction.shopId)} ·{" "}
                            {transaction.transactionId}
                          </p>

                          <p className="text-[9px] text-[#897b8e]">
                            {formatDate(transaction.createdAt)} at{" "}
                            {formatTime(transaction.createdAt)}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 sm:justify-end">
                        <span className="rounded-[6px] bg-[#f8eafa] px-2 py-1 text-[9px] font-bold text-[#8735a5]">
                          {details.label}
                        </span>

                        <span
                          className={`rounded-[6px] px-2 py-1 text-[9px] font-bold ${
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
          {!loading && !error && <div className="mt-2"><DataPagination page={page} pageCount={pageCount} pageSize={pageSize} itemLabel="Activities" onPageChange={setPage} onPageSizeChange={setPageSize} /></div>}
        </div>
      </div>
    </CustomerLayout>
  );
}

export default TransactionHistory;
