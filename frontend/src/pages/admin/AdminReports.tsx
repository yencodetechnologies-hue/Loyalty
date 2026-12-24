
import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  Download,
  ChevronDown,
  Search,
  Store,
  Users,
  Receipt,
  Gift,
  Ticket,
  ArrowUpRight,
  ArrowLeftRight,
  CalendarDays,
  CircleCheck,
  QrCode,
} from "lucide-react";

import { Button } from "../../components/ui";
import { api, downloadExport } from "../../services/api";
import adminReports from "../../assets/adminreports.png";

type ReportRow = Record<string, unknown>;

const PAGE_SIZE = 5;

function getValue(row: ReportRow, keys: string[]) {
  for (const key of keys) {
    const value = row[key];
    if (value !== undefined && value !== null && value !== "") {
      return value;
    }
  }
  return "";
}

function formatDate(value: unknown) {
  if (!value) return "—";

  const date = new Date(String(value));
  if (Number.isNaN(date.getTime())) return String(value);

  return date.toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function getStatusClass(status: string) {
  const value = status.toLowerCase();

  if (
    value.includes("complete") ||
    value.includes("success") ||
    value.includes("redeem") ||
    value.includes("unlock")
  ) {
    return "bg-green-100 text-green-800";
  }

  if (value.includes("pending")) {
    return "bg-amber-100 text-amber-800";
  }

  if (
    value.includes("fail") ||
    value.includes("cancel") ||
    value.includes("reject")
  ) {
    return "bg-red-100 text-red-700";
  }

  return "bg-purple-100 text-purple-800";
}

function MetricCard({
  icon: Icon,
  label,
  value,
  change,
}: {
  icon: typeof Store;
  label: string;
  value: string;
  change: string;
}) {
  return (
    <div className="flex min-w-0 items-center gap-4 rounded-[19px] border border-purple-100 bg-white px-4 py-4 shadow-[0_5px_14px_rgba(100,40,120,0.08)]">
      <div className="flex h-[58px] w-[58px] shrink-0 items-center justify-center rounded-[17px] bg-gradient-to-br from-fuchsia-100 to-purple-100 text-[#a000a9]">
        <Icon size={30} strokeWidth={2.3} />
      </div>

      <div className="min-w-0 flex-1">
        <p className="truncate text-[13px] font-bold text-[#321044]">
          {label}
        </p>
        <div className="mt-0.5 flex flex-wrap items-center gap-2">
          <span className="text-[27px] font-extrabold leading-none tracking-tight text-[#321044]">
            {value}
          </span>
          <span className="inline-flex items-center gap-0.5 text-xs font-bold text-green-700">
            <ArrowUpRight size={15} />
            {change}
          </span>
        </div>
      </div>
    </div>
  );
}

function FilterSelect({
  icon: Icon,
  value,
  onChange,
  options,
}: {
  icon: typeof Store;
  value: string;
  onChange: (value: string) => void;
  options: string[];
}) {
  return (
    <div className="relative min-w-0 flex-1">
      <Icon
        size={19}
        className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[#48115c]"
      />
      <select
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="h-[46px] w-full appearance-none rounded-[13px] border border-[#e9d5ef] bg-white pl-11 pr-9 text-[13px] font-bold text-[#321044] shadow-sm outline-none transition focus:border-fuchsia-400 focus:ring-2 focus:ring-fuchsia-100"
      >
        {options.map((option) => (
          <option key={option} value={option}>
            {option}
          </option>
        ))}
      </select>
      <ChevronDown
        size={17}
        className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[#321044]"
      />
    </div>
  );
}

function TransactionType({ value }: { value: string }) {
  const normalized = value.toLowerCase();

  const isRedemption = normalized.includes("redeem");
  const isQr = normalized.includes("qr");

  const Icon = isRedemption ? Gift : isQr ? QrCode : Users;

  const color = isRedemption
    ? "bg-pink-100 text-pink-700"
    : isQr
      ? "bg-sky-100 text-sky-700"
      : "bg-fuchsia-100 text-purple-800";

  return (
    <span className={`inline-flex items-center gap-2 whitespace-nowrap rounded-full px-3 py-1 text-xs font-bold ${color}`}>
      <Icon size={15} />
      {value || "Transaction"}
    </span>
  );
}

export function AdminReports() {
  const [type, setType] = useState("transactions");
  const [search, setSearch] = useState("");
  const [shop, setShop] = useState("All Shops");
  const [transactionType, setTransactionType] = useState("All Types");
  const [status, setStatus] = useState("All Status");
  const [dateRange, setDateRange] = useState("Last 30 Days");
  const [page, setPage] = useState(1);

  const query = useQuery({
    queryKey: ["admin-reports", type],
    queryFn: async () =>
      (
        await api.get("/admin/reports", {
          params: { type },
        })
      ).data.data,
  });

  const rows: ReportRow[] = query.data?.rows ?? [];

  const shops = useMemo(() => {
    const names = rows
      .map((row) =>
        String(getValue(row, ["shop", "shopName", "shop_name", "shopId"]))
      )
      .filter(Boolean);

    return ["All Shops", ...Array.from(new Set(names))];
  }, [rows]);

  const filteredRows = useMemo(() => {
    const searchValue = search.trim().toLowerCase();

    return rows.filter((row) => {
      const customer = String(
        getValue(row, ["customer", "customerName", "customer_name"])
      );
      const shopName = String(
        getValue(row, ["shop", "shopName", "shop_name", "shopId"])
      );
      const transactionId = String(
        getValue(row, ["transactionId", "transaction_id", "id", "_id"])
      );
      const rowType = String(
        getValue(row, ["type", "transactionType", "transaction_type"])
      );
      const rowStatus = String(getValue(row, ["status"]));

      const matchesSearch =
        !searchValue ||
        [customer, shopName, transactionId, rowType].some((item) =>
          item.toLowerCase().includes(searchValue)
        );

      const matchesShop = shop === "All Shops" || shopName === shop;

      const matchesType =
        transactionType === "All Types" ||
        rowType.toLowerCase() === transactionType.toLowerCase();

      const matchesStatus =
        status === "All Status" ||
        rowStatus.toLowerCase() === status.toLowerCase();

      return (
        matchesSearch &&
        matchesShop &&
        matchesType &&
        matchesStatus
      );
    });
  }, [rows, search, shop, transactionType, status]);

  const totalPages = Math.max(1, Math.ceil(filteredRows.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);

  const visibleRows = filteredRows.slice(
    (currentPage - 1) * PAGE_SIZE,
    currentPage * PAGE_SIZE
  );

  const summary = query.data?.summary ?? {};

  const metrics = [
    {
      icon: Store,
      label: "Total Shops",
      value: summary.totalShops ?? "—",
      change: summary.shopsChange ?? "",
    },
    {
      icon: Users,
      label: "Total Customers",
      value: summary.totalCustomers ?? "—",
      change: summary.customersChange ?? "",
    },
    {
      icon: Receipt,
      label: "Total Transactions",
      value: summary.totalTransactions ?? rows.length,
      change: summary.transactionsChange ?? "",
    },
    {
      icon: Gift,
      label: "Rewards Redeemed",
      value: summary.rewardsRedeemed ?? "—",
      change: summary.rewardsChange ?? "",
    },
    {
      icon: Ticket,
      label: "Stamps Issued",
      value: summary.stampsIssued ?? "—",
      change: summary.stampsChange ?? "",
    },
  ];

  return (
    <div className="w-full min-w-0 space-y-4 pb-6">

      {/* Reports Hero */}
      <section className="relative flex min-h-[178px] items-center overflow-hidden rounded-[22px] border border-fuchsia-200/70 bg-gradient-to-r from-[#fceaff] via-[#f5ddfb] to-[#edccfa] px-7 py-6 shadow-[0_7px_20px_rgba(145,50,150,0.10)] sm:px-8">
        <div className="relative z-10 max-w-[65%]">
          <p className="mb-1.5 text-[13px] font-extrabold tracking-[0.12em] text-[#b51b91]">
            LOYALTY REWARDS
          </p>

          <h1 className="text-[38px] font-extrabold leading-tight tracking-tight text-[#321044] sm:text-[46px]">
            Reports
          </h1>

          <p className="mt-1.5 text-[16px] font-medium text-[#705c7b] sm:text-[18px]">
            Export platform activity to CSV or Excel.
          </p>
        </div>

        {/* Reports illustration */}
        <div className="pointer-events-none absolute right-4 top-1/2 flex h-[95%] w-[34%] -translate-y-1/2 items-center justify-center sm:right-8 sm:w-[32%]">
          <img
            src={adminReports}
            alt="Reports analytics illustration"
            className="h-full w-full object-contain object-center"
          />
        </div>
      </section>

      {/* Summary Cards */}
      <section className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-5">
        {metrics.map((metric) => (
          <MetricCard
            key={metric.label}
            icon={metric.icon}
            label={metric.label}
            value={String(metric.value)}
            change={String(metric.change)}
          />
        ))}
      </section>

      {/* Report Type and Export Controls */}
      <section className="flex flex-wrap items-center justify-between gap-4 rounded-[20px] border border-fuchsia-100 bg-white/95 px-4 py-3 shadow-[0_5px_16px_rgba(145,50,150,0.08)] sm:px-5">
        <div className="relative w-full sm:w-[330px]">
          <select
            value={type}
            onChange={(event) => {
              setType(event.target.value);
              setPage(1);
            }}
            className="h-[52px] w-full appearance-none rounded-[15px] border-2 border-[#e8c4ef] bg-[#fffaff] px-5 pr-12 text-[16px] font-bold text-[#321044] outline-none focus:border-fuchsia-400 focus:ring-2 focus:ring-fuchsia-100"
          >
            <option value="transactions">Transactions</option>
            <option value="shops">Shops</option>
            <option value="customers">Customers</option>
            <option value="redemptions">Redemptions</option>
          </select>
          <ChevronDown
            size={21}
            className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-[#321044]"
          />
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <Button
            variant="secondary"
            onClick={() =>
              downloadExport(
                `/admin/reports/export?type=${type}&format=csv`,
                `${type}.csv`
              )
            }
          >
            <span className="flex items-center gap-2">
              <Download size={19} />
              Export CSV
            </span>
          </Button>

          <Button
            className="!border-0 !bg-gradient-to-r !from-[#a000b4] !to-[#7900a6] !text-white shadow-md hover:!brightness-110"
            onClick={() =>
              downloadExport(
                `/admin/reports/export?type=${type}&format=xlsx`,
                `${type}.xlsx`
              )
            }
          >
            <span className="flex items-center gap-2">
              <Download size={19} />
              Export Excel
            </span>
          </Button>
        </div>
      </section>

      {/* Search and Filters */}
      <section className="grid grid-cols-1 gap-3 rounded-[17px] border border-fuchsia-100 bg-white/95 p-3 shadow-[0_4px_14px_rgba(145,50,150,0.07)] lg:grid-cols-[1.7fr_1fr_1fr_1fr_1fr]">
        <div className="relative min-w-0">
          <Search
            size={20}
            className="absolute left-4 top-1/2 -translate-y-1/2 text-[#321044]"
          />
          <input
            value={search}
            onChange={(event) => {
              setSearch(event.target.value);
              setPage(1);
            }}
            placeholder="Search by transaction ID, customer or shop..."
            className="h-[44px] w-full rounded-[13px] border border-[#e9d5ef] bg-white pl-11 pr-4 text-[13px] font-medium text-[#321044] outline-none placeholder:text-[#897b91] focus:border-fuchsia-400 focus:ring-2 focus:ring-fuchsia-100"
          />
        </div>

        <FilterSelect
          icon={Store}
          value={shop}
          onChange={(value) => {
            setShop(value);
            setPage(1);
          }}
          options={shops}
        />

        <FilterSelect
          icon={ArrowLeftRight}
          value={transactionType}
          onChange={(value) => {
            setTransactionType(value);
            setPage(1);
          }}
          options={["All Types", "Stamp", "Redemption", "QR Scan", "Adjustment"]}
        />

        <FilterSelect
          icon={CircleCheck}
          value={status}
          onChange={(value) => {
            setStatus(value);
            setPage(1);
          }}
          options={["All Status", "Completed", "Pending", "Failed"]}
        />

        <FilterSelect
          icon={CalendarDays}
          value={dateRange}
          onChange={(value) => {
            setDateRange(value);
            setPage(1);
          }}
          options={["Last 7 Days", "Last 30 Days", "Last 90 Days", "All Time"]}
        />
      </section>

      {/* Transactions Report */}
      <section className="overflow-hidden rounded-[20px] border border-fuchsia-100 bg-white shadow-[0_6px_18px_rgba(145,50,150,0.09)]">
        <div className="flex items-center gap-3 px-4 pb-3 pt-4 sm:px-5">
          <div className="flex h-[47px] w-[47px] shrink-0 items-center justify-center rounded-[14px] bg-fuchsia-100 text-[#a000a9]">
            <Receipt size={27} />
          </div>

          <div>
            <h2 className="text-[21px] font-extrabold tracking-tight text-[#321044]">
              {type === "transactions"
                ? "Transactions Report"
                : `${type.charAt(0).toUpperCase()}${type.slice(1)} Report`}
            </h2>
            <p className="text-[13px] font-medium text-[#76617f]">
              A detailed report of all loyalty {type} across shops.
            </p>
          </div>
        </div>

        {query.isLoading ? (
          <div className="flex min-h-[280px] items-center justify-center">
            <div className="h-9 w-9 animate-spin rounded-full border-4 border-purple-100 border-t-purple-600" />
          </div>
        ) : query.isError ? (
          <div className="px-5 py-12 text-center text-sm font-semibold text-red-600">
            Unable to load report data. Please try again.
            <button
              onClick={() => query.refetch()}
              className="ml-2 underline"
            >
              Retry
            </button>
          </div>
        ) : visibleRows.length === 0 ? (
          <div className="px-5 py-14 text-center">
            <Receipt size={42} className="mx-auto mb-3 text-purple-300" />
            <h3 className="text-xl font-extrabold text-[#321044]">
              No report data
            </h3>
            <p className="mt-2 text-sm text-[#80688a]">
              Choose a report type or adjust your filters to view available activity.
            </p>
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[1050px] border-collapse text-left">
                <thead>
                  <tr className="bg-[#f2d8fa] text-[12px] font-extrabold uppercase text-[#641078]">
                    <th className="px-4 py-3">#</th>
                    <th className="px-4 py-3">Transaction ID</th>
                    <th className="px-4 py-3">Customer</th>
                    <th className="px-4 py-3">Shop</th>
                    <th className="px-4 py-3">Type</th>
                    <th className="px-4 py-3">Details</th>
                    <th className="px-4 py-3">Date &amp; Time</th>
                    <th className="px-4 py-3">Status</th>
                  </tr>
                </thead>

                <tbody>
                  {visibleRows.map((row, index) => {
                    const id = String(
                      getValue(row, ["transactionId", "transaction_id", "id", "_id"])
                    );
                    const customer = String(
                      getValue(row, ["customer", "customerName", "customer_name"])
                    );
                    const shopName = String(
                      getValue(row, ["shop", "shopName", "shop_name"])
                    );
                    const rowType = String(
                      getValue(row, ["type", "transactionType", "transaction_type"])
                    );
                    const details = String(
                      getValue(row, ["details", "description", "offer", "reward"])
                    );
                    const date = getValue(row, [
                      "createdAt",
                      "date",
                      "timestamp",
                      "transactionDate",
                    ]);
                    const rowStatus = String(
                      getValue(row, ["status"]) || "Completed"
                    );

                    return (
                      <tr
                        key={id || index}
                        className="border-b border-[#eee2f0] text-[13px] font-medium text-[#321044] transition hover:bg-[#fff8ff]"
                      >
                        <td className="px-4 py-3.5">
                          {(currentPage - 1) * PAGE_SIZE + index + 1}
                        </td>

                        <td className="whitespace-nowrap px-4 py-3.5 font-semibold">
                          {id || "—"}
                        </td>

                        <td className="px-4 py-3.5">
                          <div className="flex items-center gap-3">
                            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-fuchsia-100 text-xs font-extrabold text-purple-800">
                              {customer ? customer.charAt(0).toUpperCase() : "—"}
                            </span>
                            <span className="font-bold">{customer || "—"}</span>
                          </div>
                        </td>

                        <td className="px-4 py-3.5">
                          <span className="inline-flex items-center gap-2 whitespace-nowrap rounded-full bg-purple-100 px-3 py-1 font-bold text-purple-900">
                            <Store size={15} />
                            {shopName || "—"}
                          </span>
                        </td>

                        <td className="px-4 py-3.5">
                          <TransactionType value={rowType} />
                        </td>

                        <td className="px-4 py-3.5">
                          {details || "—"}
                        </td>

                        <td className="whitespace-nowrap px-4 py-3.5">
                          {formatDate(date)}
                        </td>

                        <td className="px-4 py-3.5">
                          <span className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-3 py-1 text-xs font-bold ${getStatusClass(rowStatus)}`}>
                            <CircleCheck size={15} />
                            {rowStatus}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-4 sm:px-5">
              <p className="text-[13px] font-medium text-[#321044]">
                Showing {(currentPage - 1) * PAGE_SIZE + 1} –{" "}
                {Math.min(currentPage * PAGE_SIZE, filteredRows.length)} of{" "}
                {filteredRows.length} transactions
              </p>

              <div className="flex items-center gap-2">
                <button
                  disabled={currentPage === 1}
                  onClick={() => setPage((value) => Math.max(1, value - 1))}
                  className="flex h-9 w-9 items-center justify-center rounded-[10px] border border-[#e8d5ed] text-purple-900 transition hover:bg-purple-50 disabled:opacity-40"
                >
                  ‹
                </button>

                {Array.from(
                  { length: Math.min(totalPages, 3) },
                  (_, index) => index + 1
                ).map((number) => (
                  <button
                    key={number}
                    onClick={() => setPage(number)}
                    className={`h-9 min-w-9 rounded-[10px] border px-3 text-sm font-bold ${
                      currentPage === number
                        ? "border-purple-800 bg-purple-800 text-white"
                        : "border-[#e8d5ed] bg-white text-[#321044] hover:bg-purple-50"
                    }`}
                  >
                    {number}
                  </button>
                ))}

                {totalPages > 3 && (
                  <>
                    <span className="px-1 text-purple-700">...</span>
                    <button
                      onClick={() => setPage(totalPages)}
                      className="h-9 rounded-[10px] border border-[#e8d5ed] px-3 text-sm font-bold text-[#321044] hover:bg-purple-50"
                    >
                      {totalPages}
                    </button>
                  </>
                )}

                <button
                  disabled={currentPage === totalPages}
                  onClick={() =>
                    setPage((value) => Math.min(totalPages, value + 1))
                  }
                  className="flex h-9 w-9 items-center justify-center rounded-[10px] border border-[#e8d5ed] text-purple-900 transition hover:bg-purple-50 disabled:opacity-40"
                >
                  ›
                </button>
              </div>
            </div>
          </>
        )}
      </section>
    </div>
  );
}
