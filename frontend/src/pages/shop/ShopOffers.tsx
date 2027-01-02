import { useState } from "react";
import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { Activity, CalendarClock, CirclePlay, Clock3, Filter, Gift, Layers3, Plus, Tag, UsersRound } from "lucide-react";

import offersHero from "../../assets/offershero.png";
import { ShopManagementPage, type ShopPageRow } from "../../components/ShopManagementPage";
import { ViewActionButton } from "../../components/ViewActionButton";
import { api } from "../../services/api";

type ShopOffer = { _id: string; title: string; rewardType: string; requiredStamps: number; status: string };
type OfferStatus = "all" | "active" | "inactive" | "expired";

export function ShopOffers() {
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<OfferStatus>("all");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(50);

  const query = useQuery({
    queryKey: ["shop-offers", { search, status, page, limit: pageSize }],
    queryFn: async () => (await api.get("/shop/offers", { params: { search, status: status === "all" ? undefined : status, page, limit: pageSize } })).data.data,
  });
  const summaryQuery = useQuery({
    queryKey: ["shop-offers-summary"],
    queryFn: async () => {
      const [all, active, inactive, expired, drafts] = await Promise.all([
        api.get("/shop/offers", { params: { limit: 1 } }),
        api.get("/shop/offers", { params: { status: "active", limit: 1 } }),
        api.get("/shop/offers", { params: { status: "inactive", limit: 1 } }),
        api.get("/shop/offers", { params: { status: "expired", limit: 1 } }),
        api.get("/shop/offers", { params: { status: "draft", limit: 1 } }),
      ]);
      return { total: all.data.data.total ?? 0, active: active.data.data.total ?? 0, inactive: (inactive.data.data.total ?? 0) + (drafts.data.data.total ?? 0), expired: expired.data.data.total ?? 0 };
    },
  });

  const visibleOffers: ShopOffer[] = query.data?.items ?? [];
  const summary = summaryQuery.data ?? { total: 0, active: 0, inactive: 0, expired: 0 };
  const stats = [
    { label: "Total Offers", value: summaryQuery.isLoading || summaryQuery.isError ? "–" : summary.total, icon: Tag, tone: "purple" as const, onClick: () => { setStatus("all"); setPage(1); } },
    { label: "Active Offers", value: summaryQuery.isLoading || summaryQuery.isError ? "–" : summary.active, icon: CirclePlay, tone: "green" as const, onClick: () => { setStatus("active"); setPage(1); } },
    { label: "Inactive Offers", value: summaryQuery.isLoading || summaryQuery.isError ? "–" : summary.inactive, icon: CalendarClock, tone: "orange" as const, onClick: () => { setStatus("inactive"); setPage(1); } },
    { label: "Expired Offers", value: summaryQuery.isLoading || summaryQuery.isError ? "–" : summary.expired, icon: Clock3, tone: "pink" as const, onClick: () => { setStatus("expired"); setPage(1); } },
  ];
  const rows: ShopPageRow[] = visibleOffers.map((offer) => {
    const offerStatus = offer.status?.toLowerCase() === "draft" ? "inactive" : offer.status?.toLowerCase();
    const statusTone = offerStatus === "active" ? "bg-[#e2f5e8] text-[#317947]" : offerStatus === "expired" ? "bg-[#fff0e2] text-[#b86b2b]" : "bg-[#efedf2] text-[#746b7c]";
    return {
      key: offer._id,
      cells: [
        <span className="flex items-center gap-2.5"><span className="grid h-7 w-7 shrink-0 place-items-center rounded-md bg-[#fce1f2] text-[#df258f]"><Gift size={15} /></span><b className="text-xs">{offer.title}</b></span>,
        <span className="inline-flex rounded-md bg-[#f0dafa] px-2.5 py-1 text-[10px] font-semibold text-[#8c20ae]">{offer.rewardType}</span>,
        <span className="text-xs font-semibold">{offer.requiredStamps}</span>,
        <span className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-[10px] font-semibold ${statusTone}`}><i className={`h-1.5 w-1.5 rounded-full ${offerStatus === "active" ? "bg-[#35a853]" : "bg-[#93899c]"}`} />{offerStatus === "inactive" ? "Inactive" : offer.status}</span>,
        <ViewActionButton label={`offer ${offer.title}`} to={`/shop/offers/${offer._id}`} />,
      ],
    };
  });

  return <ShopManagementPage
    title="Offers"
    description="Create and manage loyalty offers for your shop."
    heroImage={offersHero}
    heroAlt="Gift and discount offer"
    stats={stats}
    search={search}
    searchPlaceholder="Search offers..."
    onSearchChange={(value) => { setSearch(value); setPage(1); }}
    filters={<label><Filter size={14} /><select aria-label="Filter offers by status" value={status} onChange={(event) => { setStatus(event.target.value as OfferStatus); setPage(1); }}><option value="all">All Status</option><option value="active">Active</option><option value="inactive">Inactive</option><option value="expired">Expired</option></select></label>}
    actions={<Link to="/shop/offers/create" className="inline-flex h-8 shrink-0 items-center justify-center gap-1.5 rounded-md bg-[linear-gradient(90deg,#9810c7,#bd00c8)] px-3 text-[10px] font-semibold text-white shadow-sm hover:brightness-105"><Plus size={14} />Create Offer</Link>}
    columns={[{ label: "Offer Title", icon: Layers3 }, { label: "Type", icon: Tag }, { label: "Required", icon: UsersRound, align: "center" }, { label: "Status", icon: Activity }, { label: "Actions", align: "right" }]}
    rows={rows}
    loading={query.isLoading}
    loadingLabel="offers"
    error={query.isError}
    emptyTitle="No offers found"
    emptyDescription={search ? "Try another search term or clear your search." : status !== "all" ? "There are no offers with this status." : "Create a stamp or spend offer to start rewarding customers."}
    page={page}
    pageCount={query.data?.pages ?? 1}
    pageSize={pageSize}
    itemLabel="Offers"
    onPageChange={setPage}
    onPageSizeChange={(size) => { setPageSize(size); setPage(1); }}
  />;
}
