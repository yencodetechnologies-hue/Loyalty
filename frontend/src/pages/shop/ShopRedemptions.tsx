import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { CalendarDays, Gift, Tag, Users, UserRound } from "lucide-react";

import offersHero from "../../assets/offershero.png";
import { ShopManagementPage, type ShopPageRow } from "../../components/ShopManagementPage";
import { api } from "../../services/api";

type Redemption = { _id?: string; customerId?: { name?: string }; offerId?: { title?: string }; redeemedAt: string };

export function ShopRedemptions() {
  const [search, setSearch] = useState("");
  const [period, setPeriod] = useState("all");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(50);
  const query = useQuery({
    queryKey: ["shop-redemptions", { page, limit: pageSize }],
    queryFn: async () => (await api.get("/shop/redemptions", { params: { page, limit: pageSize } })).data.data,
  });

  const items: Redemption[] = query.data?.items ?? [];
  const filtered = useMemo(() => {
    const now = new Date();
    const cutoff = period === "today" ? new Date(now.getFullYear(), now.getMonth(), now.getDate())
      : period === "week" ? new Date(now.getTime() - 7 * 86400000)
      : period === "month" ? new Date(now.getFullYear(), now.getMonth(), 1) : null;
    const needle = search.trim().toLowerCase();
    return items.filter((item) => {
      const date = new Date(item.redeemedAt);
      const matchesPeriod = !cutoff || date >= cutoff;
      const matchesSearch = !needle || `${item.customerId?.name ?? ""} ${item.offerId?.title ?? ""}`.toLowerCase().includes(needle);
      return matchesPeriod && matchesSearch;
    });
  }, [items, period, search]);
  const uniqueCustomers = new Set(items.map((item) => item.customerId?.name).filter(Boolean)).size;
  const stats = [
    { label: "Total Redemptions", value: query.isLoading ? "–" : query.data?.total ?? 0, icon: Gift, tone: "purple" as const },
    { label: "Unique Customers", value: query.isLoading ? "–" : uniqueCustomers, icon: Users, tone: "pink" as const },
    { label: "Offers Redeemed", value: query.isLoading ? "–" : query.data?.total ?? 0, icon: Tag, tone: "green" as const },
  ];
  const rows: ShopPageRow[] = filtered.map((item, index) => ({
    key: item._id ?? `${item.redeemedAt}-${index}`,
    cells: [
      <span className="inline-flex items-center gap-2"><i className="grid h-7 w-7 place-items-center rounded-full bg-[#f2d5fb] text-[10px] font-bold not-italic text-[#9c20bd]">{(item.customerId?.name ?? "?").slice(0, 1).toUpperCase()}</i><b className="text-[11px]">{item.customerId?.name ?? "Unknown customer"}</b></span>,
      <b className="text-[11px]">{item.offerId?.title ?? "Reward"}</b>,
      <time className="whitespace-nowrap text-[10px]">{new Date(item.redeemedAt).toLocaleString("en-GB", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: false })}</time>,
    ],
  }));

  return <ShopManagementPage
    title="Redemptions"
    description="Rewards redeemed at this shop."
    heroImage={offersHero}
    heroAlt="Reward gift"
    stats={stats}
    search={search}
    searchPlaceholder="Search redemptions..."
    onSearchChange={setSearch}
    filters={<label><CalendarDays size={14} /><select aria-label="Filter redemptions by date" value={period} onChange={(event) => setPeriod(event.target.value)}><option value="all">All Time</option><option value="today">Today</option><option value="week">Last 7 Days</option><option value="month">This Month</option></select></label>}
    columns={[{ label: "Customer", icon: UserRound }, { label: "Offer", icon: Tag }, { label: "When", icon: CalendarDays }]}
    rows={rows}
    loading={query.isLoading}
    loadingLabel="redemptions"
    error={query.isError}
    emptyTitle={search || period !== "all" ? "No matching redemptions" : "No redemptions yet"}
    emptyDescription={search || period !== "all" ? "Try changing your search or date filter." : "Redeemed rewards appear here."}
    page={page}
    pageCount={query.data?.pages ?? 1}
    pageSize={pageSize}
    itemLabel="Redemptions"
    onPageChange={setPage}
    onPageSizeChange={(size) => { setPageSize(size); setPage(1); }}
  />;
}
