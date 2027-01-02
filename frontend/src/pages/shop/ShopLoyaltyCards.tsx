import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { CreditCard, Gift, Layers3, RefreshCw, Stamp, Users, X } from "lucide-react";

import cardsHero from "../../assets/adminrewards.png";
import { ShopManagementPage, type ShopPageRow } from "../../components/ShopManagementPage";
import { ViewActionButton } from "../../components/ViewActionButton";
import { api, apiError } from "../../services/api";

type LoyaltyCard = {
  _id: string;
  currentStamps: number;
  cycle: number;
  lifetimeStamps?: number;
  customerId?: { name?: string; mobile?: string };
  offerId?: { _id?: string; title?: string };
};
type OfferOption = { _id: string; title: string };

export function ShopCards() {
  const client = useQueryClient();
  const [search, setSearch] = useState("");
  const [offerId, setOfferId] = useState("all");
  const [selectedCardId, setSelectedCardId] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(50);

  const query = useQuery({
    queryKey: ["shop-cards", { search, offerId, page, limit: pageSize }],
    queryFn: async () => (await api.get("/shop/loyalty-cards", { params: { search, offerId: offerId === "all" ? undefined : offerId, page, limit: pageSize } })).data.data,
  });
  const summaryQuery = useQuery({
    queryKey: ["shop-cards-summary"],
    queryFn: async () => (await api.get("/shop/loyalty-cards", { params: { limit: 1, includeSummary: "true" } })).data.data,
  });
  const offersQuery = useQuery({
    queryKey: ["shop-cards-offer-options"],
    queryFn: async () => (await api.get("/shop/offers", { params: { limit: 100 } })).data.data,
  });
  const redemptionsQuery = useQuery({
    queryKey: ["shop-cards-redemption-total"],
    queryFn: async () => (await api.get("/shop/redemptions", { params: { limit: 1 } })).data.data,
  });

  const cards: LoyaltyCard[] = query.data?.items ?? [];
  const selectedCard = cards.find((card) => card._id === selectedCardId) ?? null;
  const offers: OfferOption[] = offersQuery.data?.items ?? [];
  const stats = [
    { label: "Total Cards", value: summaryQuery.isLoading || summaryQuery.isError ? "–" : summaryQuery.data?.summary?.totalCards ?? 0, icon: CreditCard, tone: "purple" as const },
    { label: "Total Stamps", value: summaryQuery.isLoading || summaryQuery.isError ? "–" : summaryQuery.data?.summary?.totalStamps ?? 0, icon: Stamp, tone: "pink" as const },
    { label: "Avg. Cycle", value: summaryQuery.isLoading || summaryQuery.isError ? "–" : Math.round(summaryQuery.data?.summary?.averageCycle ?? 0), icon: RefreshCw, tone: "green" as const },
    { label: "Redemptions", value: redemptionsQuery.isLoading || redemptionsQuery.isError ? "–" : redemptionsQuery.data?.total ?? 0, icon: Gift, tone: "orange" as const },
  ];

  async function adjust(id: string) {
    const stamps = window.prompt("Set stamp count");
    const reason = window.prompt("Reason for this audited adjustment");
    if (stamps == null || !reason) return;
    try {
      await api.post(`/shop/loyalty-cards/${id}/adjust`, { stamps: Number(stamps), reason });
      toast.success("Adjustment recorded");
      client.invalidateQueries({ queryKey: ["shop-cards"] });
      client.invalidateQueries({ queryKey: ["shop-cards-summary"] });
    } catch (error) {
      toast.error(apiError(error));
    }
  }

  const rows: ShopPageRow[] = cards.map((item) => ({
    key: item._id,
    cells: [
      <span className="inline-flex items-center gap-2.5"><i className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-[#f1ddfb] text-xs font-bold not-italic text-[#8418aa]">{item.customerId?.name?.slice(0, 1).toUpperCase() || "C"}</i><b className="text-[11px]">{item.customerId?.name ?? ""}</b></span>,
      <span className="text-[11px] font-semibold">{item.offerId?.title ?? ""}</span>,
      <span className="inline-flex min-w-9 justify-center rounded-md border border-[#c4f0d8] bg-[#e7f8ee] px-2 py-1 font-bold text-[#00a567]">{item.currentStamps}</span>,
      <span className="text-[11px] font-semibold">{item.cycle}</span>,
      <ViewActionButton label={`${item.customerId?.name ?? "customer"}'s loyalty card`} onClick={() => setSelectedCardId(item._id)} />,
    ],
  }));

  return <ShopManagementPage
    title="Loyalty Cards"
    description="Track customer stamps and reward progress at your shop."
    heroImage={cardsHero}
    heroAlt="Loyalty card and reward gift"
    stats={stats}
    search={search}
    searchPlaceholder="Search loyalty cards..."
    onSearchChange={(value) => { setSearch(value); setPage(1); }}
    filters={<label><Users size={14} /><select aria-label="Filter loyalty cards by offer" value={offerId} onChange={(event) => { setOfferId(event.target.value); setPage(1); }}><option value="all">All Offers</option>{offers.map((offer) => <option key={offer._id} value={offer._id}>{offer.title}</option>)}</select></label>}
    columns={[{ label: "Customer", icon: Users }, { label: "Offer", icon: Gift }, { label: "Stamps", icon: Layers3, align: "center" }, { label: "Cycle", icon: RefreshCw, align: "center" }, { label: "Actions", align: "right" }]}
    rows={rows}
    loading={query.isLoading}
    loadingLabel="loyalty cards"
    error={query.isError}
    emptyTitle="No loyalty cards"
    emptyDescription={search || offerId !== "all" ? "No loyalty cards match your search or offer filter." : "A card is created when a customer receives the first stamp."}
    page={page}
    pageCount={query.data?.pages ?? 1}
    pageSize={pageSize}
    itemLabel="Loyalty cards"
    onPageChange={setPage}
    onPageSizeChange={(size) => { setPageSize(size); setPage(1); }}
  >
    {selectedCard && <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#30103f]/35 p-4" onClick={() => setSelectedCardId(null)}>
      <section role="dialog" aria-modal="true" aria-labelledby="loyalty-card-details-title" className="w-full max-w-sm rounded-lg border border-[#eedaf7] bg-white p-4 shadow-xl" onClick={(event) => event.stopPropagation()}>
        <div className="flex items-start justify-between"><div><p className="text-[9px] font-bold uppercase tracking-wide text-[#a21caf]">Loyalty card</p><h2 id="loyalty-card-details-title" className="mt-1 text-base font-bold text-[#321044]">{selectedCard.customerId?.name ?? "Customer"}</h2></div><button type="button" aria-label="Close loyalty card details" onClick={() => setSelectedCardId(null)} className="grid h-7 w-7 place-items-center rounded-md text-[#684575] hover:bg-[#f7eafa]"><X size={16} /></button></div>
        <div className="mt-3 space-y-2 rounded-lg bg-[#fbf5fd] p-3 text-xs">
          <p><span className="font-semibold text-[#684575]">Offer:</span> {selectedCard.offerId?.title ?? "—"}</p>
          <p><span className="font-semibold text-[#684575]">Progress:</span> {selectedCard.currentStamps} stamps</p>
          <p><span className="font-semibold text-[#684575]">Cycle:</span> {selectedCard.cycle}</p>
          <p><span className="font-semibold text-[#684575]">Lifetime stamps:</span> {selectedCard.lifetimeStamps ?? selectedCard.currentStamps}</p>
          {selectedCard.customerId?.mobile && <p><span className="font-semibold text-[#684575]">Mobile:</span> {selectedCard.customerId.mobile}</p>}
        </div>
        <button type="button" onClick={() => void adjust(selectedCard._id)} className="mt-3 h-8 w-full rounded-md border border-[#edc9f5] text-[10px] font-semibold text-[#8a1aa6] hover:bg-[#fcf2ff]">Adjust progress</button>
      </section>
    </div>}
  </ShopManagementPage>;
}
