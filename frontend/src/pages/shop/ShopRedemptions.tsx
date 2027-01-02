import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { CalendarDays, Gift, RefreshCw, Tag, Users, UserRound, X } from "lucide-react";

import offersHero from "../../assets/offershero.png";
import { ShopManagementPage, type ShopPageRow } from "../../components/ShopManagementPage";
import { ViewActionButton } from "../../components/ViewActionButton";
import { api } from "../../services/api";

type Redemption = {
  _id: string;
  customerId?: { name?: string; mobile?: string } | null;
  offerId?: { title?: string } | null;
  rewardId?: { title?: string; description?: string; quantity?: number; status?: string } | null;
  shopId?: { name?: string } | null;
  actorId?: { name?: string } | null;
  transactionId: string;
  redeemedAt: string;
};

export function ShopRedemptions() {
  const [search, setSearch] = useState("");
  const [period, setPeriod] = useState("all");
  const [selectedRedemption, setSelectedRedemption] = useState<Redemption | null>(null);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(50);
  const dateRange = useMemo(() => {
    const now = new Date();
    if (period === "today") {
      return { from: new Date(now.getFullYear(), now.getMonth(), now.getDate()), to: now };
    }
    if (period === "week") {
      return { from: new Date(now.getTime() - 7 * 86400000), to: now };
    }
    if (period === "month") {
      return { from: new Date(now.getFullYear(), now.getMonth(), 1), to: now };
    }
    return null;
  }, [period]);
  const query = useQuery({
    queryKey: ["shop-redemptions", { period, page, limit: pageSize }],
    queryFn: async () => (await api.get("/shop/redemptions", {
      params: {
        page,
        limit: pageSize,
        includeSummary: "true",
        from: dateRange?.from.toISOString(),
        to: dateRange?.to.toISOString(),
      },
    })).data.data,
  });

  const items: Redemption[] = query.data?.items ?? [];
  const filtered = useMemo(() => {
    const needle = search.trim().toLowerCase();
    return items.filter((item) => !needle || `${item.customerId?.name ?? ""} ${item.offerId?.title ?? ""}`.toLowerCase().includes(needle));
  }, [items, search]);
  const stats = [
    { label: "Total Redemptions", value: query.isLoading || query.isError ? "–" : query.data?.summary?.total ?? 0, icon: Gift, tone: "purple" as const },
    { label: "Customers", value: query.isLoading || query.isError ? "–" : query.data?.summary?.customers ?? 0, icon: Users, tone: "pink" as const },
    { label: "Offers Redeemed", value: query.isLoading || query.isError ? "–" : query.data?.summary?.offers ?? 0, icon: Tag, tone: "green" as const },
    { label: "Repeat Redemptions", value: query.isLoading || query.isError ? "–" : query.data?.summary?.repeatRedemptions ?? 0, icon: RefreshCw, tone: "orange" as const },
  ];
  const rows: ShopPageRow[] = filtered.map((item, index) => ({
    key: item._id ?? `${item.redeemedAt}-${index}`,
    cells: [
      <span className="inline-flex items-center gap-2"><i className="grid h-7 w-7 place-items-center rounded-full bg-[#f2d5fb] text-[10px] font-bold not-italic text-[#9c20bd]">{(item.customerId?.name ?? "?").slice(0, 1).toUpperCase()}</i><b className="text-[11px]">{item.customerId?.name ?? "Unknown customer"}</b></span>,
      <b className="text-[11px]">{item.offerId?.title ?? "Reward"}</b>,
      <time className="whitespace-nowrap text-[10px]">{new Date(item.redeemedAt).toLocaleString("en-GB", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: false })}</time>,
      <ViewActionButton label="redemption details" onClick={() => setSelectedRedemption(item)} />,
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
    onSearchChange={(value) => { setSearch(value); setPage(1); }}
    filters={<label><CalendarDays size={14} /><select aria-label="Filter redemptions by date" value={period} onChange={(event) => { setPeriod(event.target.value); setPage(1); }}><option value="all">All Time</option><option value="today">Today</option><option value="week">Last 7 Days</option><option value="month">This Month</option></select></label>}
    columns={[
      { label: "Customer", icon: UserRound, className: "w-[28%]" },
      { label: "Offer", icon: Tag, className: "w-[24%]" },
      { label: "When", icon: CalendarDays, className: "w-[32%]" },
      { label: "Actions", align: "right", className: "w-[16%]" },
    ]}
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
  >
    {selectedRedemption && <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#30103f]/35 p-4" onClick={() => setSelectedRedemption(null)}>
      <section role="dialog" aria-modal="true" aria-labelledby="redemption-details-title" className="w-full max-w-sm rounded-lg border border-[#eedaf7] bg-white p-4 shadow-xl" onClick={(event) => event.stopPropagation()}>
        <div className="flex items-start justify-between">
          <div><p className="text-[9px] font-bold uppercase tracking-wide text-[#a21caf]">Redemption details</p><h2 id="redemption-details-title" className="mt-1 text-base font-bold text-[#321044]">{selectedRedemption.customerId?.name ?? "Customer"}</h2></div>
          <button type="button" aria-label="Close redemption details" onClick={() => setSelectedRedemption(null)} className="grid h-7 w-7 place-items-center rounded-md text-[#684575] hover:bg-[#f7eafa]"><X size={16} /></button>
        </div>
        <div className="mt-3 space-y-2 rounded-lg bg-[#fbf5fd] p-3 text-xs">
          <p><span className="font-semibold text-[#684575]">Mobile:</span> {selectedRedemption.customerId?.mobile ?? "—"}</p>
          <p><span className="font-semibold text-[#684575]">Offer:</span> {selectedRedemption.offerId?.title ?? "—"}</p>
          <p><span className="font-semibold text-[#684575]">Reward:</span> {selectedRedemption.rewardId?.title ?? "—"}</p>
          {selectedRedemption.rewardId?.description && <p><span className="font-semibold text-[#684575]">Description:</span> {selectedRedemption.rewardId.description}</p>}
          <p><span className="font-semibold text-[#684575]">Quantity:</span> {selectedRedemption.rewardId?.quantity ?? 1}</p>
          <p><span className="font-semibold text-[#684575]">Redeemed:</span> {new Date(selectedRedemption.redeemedAt).toLocaleString()}</p>
          <p><span className="font-semibold text-[#684575]">Shop:</span> {selectedRedemption.shopId?.name ?? "—"}</p>
          <p><span className="font-semibold text-[#684575]">Redeemed by:</span> {selectedRedemption.actorId?.name ?? "—"}</p>
          <p className="break-all"><span className="font-semibold text-[#684575]">Transaction ID:</span> {selectedRedemption.transactionId}</p>
          <p className="break-all"><span className="font-semibold text-[#684575]">Redemption ID:</span> {selectedRedemption._id}</p>
        </div>
      </section>
    </div>}
  </ShopManagementPage>;
}
