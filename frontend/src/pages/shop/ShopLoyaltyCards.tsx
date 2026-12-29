import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { CreditCard, Gift, Layers3, Pencil, RefreshCw, Stamp, Users } from "lucide-react";

import cardsHero from "../../assets/adminrewards.png";
import { ShopManagementPage, type ShopPageRow } from "../../components/ShopManagementPage";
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
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(50);

  const query = useQuery({
    queryKey: ["shop-cards", { search, offerId, page, limit: pageSize }],
    queryFn: async () => (await api.get("/shop/loyalty-cards", { params: { search, offerId: offerId === "all" ? undefined : offerId, page, limit: pageSize } })).data.data,
  });
  const summaryQuery = useQuery({
    queryKey: ["shop-cards-summary"],
    queryFn: async () => (await api.get("/shop/loyalty-cards", { params: { limit: 100 } })).data.data,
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
  const allCards: LoyaltyCard[] = summaryQuery.data?.items ?? [];
  const offers: OfferOption[] = offersQuery.data?.items ?? [];
  const stats = [
    { label: "Total Cards", value: summaryQuery.isLoading ? "–" : summaryQuery.data?.total ?? 0, icon: CreditCard, tone: "purple" as const },
    { label: "Total Stamps", value: summaryQuery.isLoading ? "–" : allCards.reduce((total, card) => total + (card.currentStamps ?? 0), 0), icon: Stamp, tone: "pink" as const },
    { label: "Avg. Cycle", value: summaryQuery.isLoading ? "–" : allCards.length ? Math.round(allCards.reduce((total, card) => total + (card.cycle ?? 0), 0) / allCards.length) : 0, icon: RefreshCw, tone: "green" as const },
    { label: "Redemptions", value: redemptionsQuery.isLoading ? "–" : redemptionsQuery.data?.total ?? 0, icon: Gift, tone: "orange" as const },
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
      <button type="button" onClick={() => adjust(item._id)} className="inline-flex h-7 items-center gap-1 rounded-md border border-[#dfc5f5] px-2.5 text-[10px] font-bold text-[#7e12aa] hover:bg-[#fcf2ff]"><Pencil size={13} />Adjust</button>,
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
  />;
}
