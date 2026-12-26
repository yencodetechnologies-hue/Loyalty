
import { useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  Search,
  Phone,
  Check,
  Ban,
  UsersRound,
  CircleCheck,
  PauseCircle,
  Store,
  Unlink,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";

import { api, apiError } from "../../services/api";
import adminCustomerImage from "../../assets/admincustomer.png";
import {
  EmptyState,
  SearchField,
  Skeleton,
  StatusBadge,
} from "../../components/ui";

type ShopInfo = {
  _id?: string;
  id?: string;
  name?: string;
};

type Customer = {
  _id: string;
  name: string;
  mobile: string;
  status: string;
  associatedShops?: ShopInfo[];
  shops?: ShopInfo[];
  shopId?: ShopInfo | string | null;
  shopName?: string;
};

type CustomerStats = {
  total?: number;
  active?: number;
  inactive?: number;
  linked?: number;
  unlinked?: number;
};

type CustomersResponse = {
  items: Customer[];
  total?: number;
  page?: number;
  limit?: number;
  totalPages?: number;
  stats?: CustomerStats;
};

export function AdminCustomers() {
  const [search, setSearch] = useState("");
  const [shopFilter, setShopFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [page, setPage] = useState(1);

  const limit = 4;
  const client = useQueryClient();

  const query = useQuery<CustomersResponse>({
    queryKey: [
      "admin-customers",
      { search, statusFilter, page, limit },
    ],
    queryFn: async () => {
      const response = await api.get("/admin/customers", {
        params: {
          search,
          page,
          limit,
          ...(statusFilter !== "all"
            ? { status: statusFilter }
            : {}),
        },
      });

      return response.data.data;
    },
  });

  const customers = query.data?.items ?? [];
  const total = query.data?.total ?? customers.length;
  const totalPages =
    query.data?.totalPages ??
    Math.max(1, Math.ceil(total / limit));

  function getShopNames(customer: Customer): string[] {
    const associated =
      customer.associatedShops ??
      customer.shops ??
      [];

    const names = associated
      .map((shop) => shop?.name)
      .filter((name): name is string => Boolean(name));

    if (names.length > 0) {
      return [...new Set(names)];
    }

    if (customer.shopId && typeof customer.shopId === "object") {
      return customer.shopId.name
        ? [customer.shopId.name]
        : [];
    }

    if (customer.shopName) {
      return [customer.shopName];
    }

    return [];
  }

  const shopOptions = useMemo(() => {
    const names = customers.flatMap(getShopNames);
    return [...new Set(names)].sort();
  }, [customers]);

  const visibleCustomers = customers.filter((customer) => {
    if (shopFilter === "all") return true;

    if (shopFilter === "unlinked") {
      return getShopNames(customer).length === 0;
    }

    return getShopNames(customer).includes(shopFilter);
  });

  const stats = query.data?.stats;

  async function setStatus(id: string, status: string) {
    try {
      await api.put(`/admin/customers/${id}`, { status });

      toast.success(
        status === "active"
          ? "Customer activated successfully"
          : "Customer deactivated successfully"
      );

      await client.invalidateQueries({
        queryKey: ["admin-customers"],
      });
    } catch (error) {
      toast.error(apiError(error));
    }
  }

  function changePage(nextPage: number) {
    if (nextPage < 1 || nextPage > totalPages) return;
    setPage(nextPage);
  }

  function handleSearch(value: string) {
    setSearch(value);
    setPage(1);
  }

  function handleStatusFilter(value: string) {
    setStatusFilter(value);
    setPage(1);
  }

  function handleShopFilter(value: string) {
    setShopFilter(value);
    setPage(1);
  }

  const metricCards = [
    {
      label: "Total Customers",
      value: stats?.total ?? total,
      icon: <UsersRound size={23} />,
      iconStyle: "bg-[#f8dcfb] text-[#a20caf]",
    },
    {
      label: "Active Customers",
      value: stats?.active,
      icon: <CircleCheck size={23} />,
      iconStyle: "bg-[#def7e9] text-[#07864b]",
    },
    {
      label: "Inactive Customers",
      value: stats?.inactive,
      icon: <PauseCircle size={23} />,
      iconStyle: "bg-[#ffe8eb] text-[#d52d45]",
    },
    {
      label: "Shop-Linked Customers",
      value: stats?.linked,
      icon: <Store size={23} />,
      iconStyle: "bg-[#f2ddfc] text-[#8b16ad]",
    },
    {
      label: "Not Linked to a Shop",
      value: stats?.unlinked,
      icon: <Unlink size={23} />,
      iconStyle: "bg-[#f2eafa] text-[#75418c]",
    },
  ];

  return (
    <div className="w-full min-w-0 space-y-5">

      {/* PAGE HERO */}
      <section className="relative flex min-h-[145px] items-center justify-between overflow-hidden rounded-[20px] border border-[#f0d9fa] bg-gradient-to-r from-[#fbeaff] via-[#f7e3fc] to-[#f1d5fa] px-6 py-6 shadow-[0_8px_24px_rgba(105,55,120,0.07)] sm:px-10">

        <div className="relative z-10 max-w-[75%]">
          <p className="mb-2 text-[12px] font-extrabold uppercase tracking-[1.4px] text-[#b91c91]">
            Loyalty Rewards
          </p>

          <h1 className="text-[30px] font-extrabold leading-tight tracking-tight text-[#321044] sm:text-[38px]">
            Customers
          </h1>

          <p className="mt-1.5 text-[13px] font-medium leading-relaxed text-[#70577d] sm:text-[15px]">
            Manage all registered customers, view their shop association and account status.
          </p>
        </div>

        <div className="absolute right-4 top-1/2 flex h-[125px] w-[190px] -translate-y-1/2 items-center justify-center sm:right-10 sm:h-[145px] sm:w-[250px]">
          <img
            src={adminCustomerImage}
            alt="Customers illustration"
            className="h-full w-full object-contain"
          />
        </div>
      </section>

      {/* SUMMARY CARDS */}
      <section className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-5">

        {metricCards.map((card) => (
          <div
            key={card.label}
            className="flex min-h-[95px] items-center gap-3 rounded-[17px] border border-[#f4e4f8] bg-white px-4 py-4 shadow-[0_6px_18px_rgba(105,55,120,0.07)]"
          >
            <div
              className={`flex h-[48px] w-[48px] shrink-0 items-center justify-center rounded-[14px] ${card.iconStyle}`}
            >
              {card.icon}
            </div>

            <div className="min-w-0">
              <p className="text-[12px] font-semibold leading-5 text-[#49305a]">
                {card.label}
              </p>

              <p className="mt-0.5 text-[25px] font-extrabold leading-tight text-[#321044]">
                {card.value === undefined
                  ? "—"
                  : card.value.toLocaleString("en-IN")}
              </p>
            </div>
          </div>
        ))}

      </section>

      {/* SEARCH AND FILTERS */}
      <section className="flex flex-col gap-3 rounded-[18px] border border-[#f2e5f6] bg-white p-4 shadow-[0_6px_18px_rgba(105,55,120,0.05)] lg:flex-row lg:items-center lg:justify-between">

        {/* Search */}
        <SearchField
            icon={<Search size={20} />}
            wrapperClassName="flex h-[48px] w-full items-center gap-3 rounded-[12px] border border-[#e8d5ef] bg-white px-4 transition focus-within:border-[#b43ac0] lg:max-w-[500px]"
            iconClassName="static shrink-0 translate-y-0 text-[#55236c]"
            placeholder="Search by name or mobile..."
            value={search}
            onChange={(event) => handleSearch(event.target.value)}
            className="h-full w-full bg-transparent pl-0 text-[14px] text-[#321044] outline-none placeholder:text-[#9b8ba3]"
          />

        <div className="flex flex-col gap-3 sm:flex-row">

          {/* Shop filter */}
          <div className="relative min-w-0 sm:w-[215px]">
            <Store
              size={19}
              className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[#55236c]"
            />

            <select
              value={shopFilter}
              onChange={(event) =>
                handleShopFilter(event.target.value)
              }
              className="h-[48px] w-full appearance-none rounded-[12px] border border-[#e8d5ef] bg-white pl-11 pr-10 text-[13px] font-semibold text-[#321044] outline-none focus:border-[#b43ac0]"
            >
              <option value="all">All Shops</option>
              <option value="unlinked">Not Linked to a Shop</option>
              {shopOptions.map((shop) => (
                <option key={shop} value={shop}>
                  {shop}
                </option>
              ))}
            </select>

            <ChevronDown
              size={18}
              className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-[#321044]"
            />
          </div>

          {/* Status filter */}
          <div className="relative min-w-0 sm:w-[190px]">
            <CircleCheck
              size={18}
              className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[#55236c]"
            />

            <select
              value={statusFilter}
              onChange={(event) =>
                handleStatusFilter(event.target.value)
              }
              className="h-[48px] w-full appearance-none rounded-[12px] border border-[#e8d5ef] bg-white pl-11 pr-10 text-[13px] font-semibold text-[#321044] outline-none focus:border-[#b43ac0]"
            >
              <option value="all">All Status</option>
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
              <option value="pending">Pending</option>
              <option value="deletion_requested">Deletion Requested</option>
            </select>

            <ChevronDown
              size={18}
              className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-[#321044]"
            />
          </div>
        </div>
      </section>

      {/* LOADING */}
      {query.isLoading && (
        <div className="rounded-[18px] border border-purple-100 bg-white p-5 shadow-sm">
          <Skeleton className="h-48 w-full" />
        </div>
      )}

      {/* ERROR */}
      {query.isError && (
        <div className="rounded-[18px] border border-red-100 bg-white p-6 text-center">
          <p className="text-sm font-semibold text-red-600">
            {apiError(query.error)}
          </p>

          <button
            type="button"
            onClick={() => query.refetch()}
            className="mt-3 rounded-lg bg-[#8616a8] px-4 py-2 text-sm font-semibold text-white"
          >
            Retry
          </button>
        </div>
      )}

      {/* EMPTY STATE */}
      {!query.isLoading &&
        !query.isError &&
        visibleCustomers.length === 0 && (
          <EmptyState
            title="No customers found"
            body="Try changing your search or filter to find customers."
          />
        )}

      {/* CUSTOMER TABLE */}
      {!query.isLoading &&
        !query.isError &&
        visibleCustomers.length > 0 && (
          <section className="w-full overflow-hidden rounded-[19px] border border-[#f0e1f5] bg-white shadow-[0_8px_22px_rgba(105,55,120,0.07)]">

            <div className="w-full overflow-x-auto">
              <table className="w-full min-w-[950px] table-auto text-left">

                <thead className="bg-[#f4defa]">
                  <tr className="text-[12px] font-extrabold uppercase tracking-wide text-[#76218c]">
                    <th className="w-[65px] px-5 py-4">#</th>
                    <th className="px-5 py-4">Name</th>
                    <th className="px-5 py-4">Mobile</th>
                    <th className="px-5 py-4">Associated Shop(s)</th>
                    <th className="px-5 py-4">Status</th>
                    <th className="px-5 py-4">Actions</th>
                  </tr>
                </thead>

                <tbody>
                  {visibleCustomers.map((item, index) => {
                    const shops = getShopNames(item);
                    const isActive = item.status === "active";

                    return (
                      <tr
                        key={item._id}
                        className="border-t border-[#f3e9f6] transition-colors hover:bg-[#fff9ff]"
                      >
                        {/* Number */}
                        <td className="px-5 py-3.5 text-[14px] font-semibold text-[#321044]">
                          {(page - 1) * limit + index + 1}
                        </td>

                        {/* Customer name */}
                        <td className="whitespace-nowrap px-5 py-3.5">
                          <div className="flex items-center gap-3">
                            <div className="flex h-[42px] w-[42px] shrink-0 items-center justify-center rounded-full bg-[#f3d9f8] text-[15px] font-extrabold text-[#9416ad]">
                              {item.name?.charAt(0)?.toUpperCase() || "C"}
                            </div>

                            <span className="text-[14px] font-bold text-[#321044]">
                              {item.name}
                            </span>
                          </div>
                        </td>

                        {/* Mobile */}
                        <td className="whitespace-nowrap px-5 py-3.5">
                          <div className="flex items-center gap-2.5 text-[14px] text-[#62536b]">
                            <Phone
                              size={18}
                              className="text-[#8e1a9f]"
                            />
                            {item.mobile}
                          </div>
                        </td>

                        {/* Associated shops */}
                        <td className="px-5 py-3.5">
                          <div className="flex min-w-[150px] flex-wrap gap-2">
                            {shops.length > 0 ? (
                              shops.map((shop) => (
                                <span
                                  key={shop}
                                  className="inline-flex items-center gap-2 whitespace-nowrap rounded-full bg-[#f8e5fc] px-3 py-2 text-[12px] font-bold text-[#64127e]"
                                >
                                  <Store size={15} />
                                  {shop}
                                </span>
                              ))
                            ) : (
                              <span className="inline-flex items-center gap-2 whitespace-nowrap rounded-full bg-[#f0ebf3] px-3 py-2 text-[12px] font-semibold text-[#594663]">
                                <Unlink size={15} />
                                Not linked
                              </span>
                            )}
                          </div>
                        </td>

                        {/* Status */}
                        <td className="whitespace-nowrap px-5 py-3.5">
                          <StatusBadge status={item.status} />
                        </td>

                        {/* Actions */}
                        <td className="whitespace-nowrap px-5 py-3.5">
                          <div className="flex items-center gap-2.5">

                            <button
                              type="button"
                              disabled={isActive}
                              onClick={() =>
                                setStatus(item._id, "active")
                              }
                              className="inline-flex h-[38px] items-center justify-center gap-2 rounded-[11px] border border-[#d9b7e5] bg-white px-4 text-[12px] font-bold text-[#781c98] shadow-sm transition hover:bg-[#fbf0ff] disabled:cursor-not-allowed disabled:border-[#eee4f0] disabled:bg-[#f8f2f9] disabled:text-[#b6a5bc]"
                            >
                              <Check size={16} />
                              Activate
                            </button>

                            <button
                              type="button"
                              disabled={item.status === "inactive"}
                              onClick={() =>
                                setStatus(item._id, "inactive")
                              }
                              className="inline-flex h-[38px] items-center justify-center gap-2 rounded-[11px] bg-gradient-to-r from-[#e50065] to-[#c90079] px-4 text-[12px] font-bold text-white shadow-sm transition hover:brightness-95 disabled:cursor-not-allowed disabled:bg-none disabled:bg-[#f6eff7] disabled:text-[#b9a9be] disabled:shadow-none"
                            >
                              <Ban size={16} />
                              Deactivate
                            </button>

                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* PAGINATION */}
            <div className="flex flex-col gap-4 border-t border-[#f2e5f6] px-5 py-5 sm:flex-row sm:items-center sm:justify-between">

              <p className="text-[13px] font-medium text-[#55376a]">
                Showing{" "}
                <span className="font-bold">
                  {total === 0 ? 0 : (page - 1) * limit + 1}
                </span>
                {" - "}
                <span className="font-bold">
                  {Math.min(page * limit, total)}
                </span>
                {" "}of{" "}
                <span className="font-bold">
                  {total.toLocaleString("en-IN")}
                </span>
                {" "}customers
              </p>

              <div className="flex items-center gap-2">

                <button
                  type="button"
                  disabled={page <= 1}
                  onClick={() => changePage(page - 1)}
                  className="flex h-[40px] w-[40px] items-center justify-center rounded-[11px] border border-[#ead9f0] bg-white text-[#7a328f] transition hover:bg-[#faf0ff] disabled:cursor-not-allowed disabled:opacity-40"
                  aria-label="Previous page"
                >
                  <ChevronLeft size={20} />
                </button>

                {Array.from(
                  { length: Math.min(totalPages, 3) },
                  (_, index) => {
                    const pageNumber =
                      totalPages <= 3
                        ? index + 1
                        : page <= 2
                          ? index + 1
                          : page >= totalPages - 1
                            ? totalPages - 2 + index
                            : page - 1 + index;

                    return (
                      <button
                        key={pageNumber}
                        type="button"
                        onClick={() => changePage(pageNumber)}
                        className={`h-[40px] min-w-[40px] rounded-[11px] px-3 text-[13px] font-bold transition ${
                          page === pageNumber
                            ? "bg-[#8616a8] text-white shadow-sm"
                            : "border border-[#f0e3f4] bg-[#fbf5fd] text-[#462153] hover:bg-[#f3e2fa]"
                        }`}
                      >
                        {pageNumber}
                      </button>
                    );
                  }
                )}

                {totalPages > 3 && page < totalPages - 1 && (
                  <>
                    <span className="px-1 text-[#765484]">...</span>

                    <button
                      type="button"
                      onClick={() => changePage(totalPages)}
                      className="h-[40px] min-w-[45px] rounded-[11px] border border-[#f0e3f4] bg-[#fbf5fd] px-3 text-[13px] font-bold text-[#462153] hover:bg-[#f3e2fa]"
                    >
                      {totalPages}
                    </button>
                  </>
                )}

                <button
                  type="button"
                  disabled={page >= totalPages}
                  onClick={() => changePage(page + 1)}
                  className="flex h-[40px] w-[40px] items-center justify-center rounded-[11px] border border-[#ead9f0] bg-white text-[#7a328f] transition hover:bg-[#faf0ff] disabled:cursor-not-allowed disabled:opacity-40"
                  aria-label="Next page"
                >
                  <ChevronRight size={20} />
                </button>

              </div>
            </div>
          </section>
        )}
    </div>
  );
}
