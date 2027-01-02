import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { CalendarDays, Check, Clock3, Gift, History, Search, Store, Ticket, UserRound } from "lucide-react";
import { ShopPageHero } from "../../components/ShopPageHero";
import { ShopPageStats, type ShopPageStat } from "../../components/ShopPageStats";
import { DataPagination } from "../../components/DataPagination";
import { DataTable } from "../../components/DataTable";
import { api } from "../../services/api";
import rewardsHero from "../../assets/adminrewards.png";
import "./AdminRewards.css";

type Shop = { _id: string; name: string };
type Reward = { _id: string; title: string; shopId?: { _id?: string; name?: string }; customerId?: { name?: string }; status: string; unlockedAt?: string };
type Redemption = { _id: string; shopId?: { _id?: string; name?: string }; customerId?: { name?: string }; offerId?: { title?: string }; redeemedAt?: string };
type PageData<T> = { items: T[]; total: number; pages: number };

function formatDate(value?: string) {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleString("en-IN", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });
}

export function AdminRewards() {
  const [rewardSearch, setRewardSearch] = useState("");
  const [redemptionSearch, setRedemptionSearch] = useState("");
  const [rewardShop, setRewardShop] = useState("");
  const [redemptionShop, setRedemptionShop] = useState("");
  const [rewardPage, setRewardPage] = useState(1);
  const [redemptionPage, setRedemptionPage] = useState(1);
  const [rewardPageSize, setRewardPageSize] = useState(50);
  const [redemptionPageSize, setRedemptionPageSize] = useState(50);

  const rewards = useQuery<PageData<Reward>>({
    queryKey: ["admin-rewards", { rewardSearch, rewardShop, rewardPage, limit: rewardPageSize }],
    queryFn: async () => (await api.get("/admin/rewards", { params: { search: rewardSearch, page: rewardPage, limit: rewardPageSize, ...(rewardShop ? { shopId: rewardShop } : {}) } })).data.data,
  });
  const redemptions = useQuery<PageData<Redemption>>({
    queryKey: ["admin-redemptions", { redemptionSearch, redemptionShop, redemptionPage, limit: redemptionPageSize }],
    queryFn: async () => (await api.get("/admin/redemptions", { params: { search: redemptionSearch, page: redemptionPage, limit: redemptionPageSize, ...(redemptionShop ? { shopId: redemptionShop } : {}) } })).data.data,
  });
  const shopsQuery = useQuery<Shop[]>({
    queryKey: ["admin-reward-shop-options"],
    queryFn: async () => (await api.get("/admin/shops", { params: { limit: 100 } })).data.data.items,
  });
  const summary = useQuery({
    queryKey: ["admin-reward-summary"],
    queryFn: async () => {
      const [total, redeemed, pending] = await Promise.all([
        api.get("/admin/rewards", { params: { limit: 1 } }),
        api.get("/admin/rewards", { params: { status: "redeemed", limit: 1 } }),
        api.get("/admin/rewards", { params: { status: "available", limit: 1 } }),
      ]);
      return { total: total.data.data.total, redeemed: redeemed.data.data.total, pending: pending.data.data.total };
    },
  });

  const stats: ShopPageStat[] = [
    { label: "Total Rewards", value: summary.data?.total ?? "—", icon: Gift, tone: "purple" },
    { label: "Redeemed Rewards", value: summary.data?.redeemed ?? "—", icon: Check, tone: "green" },
    { label: "Pending Rewards", value: summary.data?.pending ?? "—", icon: Clock3, tone: "orange" },
  ];
  const shopOptions = shopsQuery.data ?? [];

  return <div className="admin-rewards-page">
    <ShopPageHero title="Rewards" description="Unlock rewards and redemption history." image={rewardsHero} imageAlt="Gift reward illustration" />
    <ShopPageStats stats={stats} label="Rewards" />

    <section className="admin-reward-section">
      <header className="admin-reward-section-header"><div className="admin-reward-section-title"><span><Gift size={19} /></span><div><h2>Unlocked Rewards</h2><p>Rewards that are available to be redeemed.</p></div></div><div className="admin-reward-filters"><label className="admin-reward-search"><Search size={14} /><input type="search" aria-label="Search rewards" placeholder="Search rewards..." value={rewardSearch} onChange={(event) => { setRewardSearch(event.target.value); setRewardPage(1); }} /></label><label className="admin-reward-shop-filter"><Store size={14} /><select aria-label="Filter rewards by shop" value={rewardShop} onChange={(event) => { setRewardShop(event.target.value); setRewardPage(1); }}><option value="">All Shops</option>{shopOptions.map((shop) => <option key={shop._id} value={shop._id}>{shop.name}</option>)}</select></label></div></header>
      {(rewards.data?.items?.length ?? 0) > 0 && <DataTable compact bare wrapperClassName="admin-reward-table-scroll" tableClassName="admin-reward-table" columns={["Reward", "Shop", "Customer", "Status", "Unlocked On"]} rows={(rewards.data?.items ?? []).map((item) => [<span className="admin-reward-cell"><i><Gift size={13} /></i><b>{item.title}</b></span>, <span className="admin-reward-cell"><Store size={13} />{item.shopId?.name || "—"}</span>, <span className="admin-reward-cell"><UserRound size={13} />{item.customerId?.name || "—"}</span>, <span className={`admin-reward-status ${item.status}`}><i />{item.status.charAt(0).toUpperCase() + item.status.slice(1)}</span>, <span className="admin-reward-cell admin-reward-date"><CalendarDays size={13} />{formatDate(item.unlockedAt)}</span>])} />}
      {rewards.isLoading ? <div className="admin-reward-message">Loading rewards...</div> : rewards.isError ? <div className="admin-reward-message is-error">Couldn't load rewards.</div> : !rewards.data?.items.length ? <div className="admin-reward-message">No rewards found.</div> : null}
      <DataPagination page={rewardPage} pageCount={rewards.data?.pages ?? 1} pageSize={rewardPageSize} itemLabel="Rewards" onPageChange={setRewardPage} onPageSizeChange={(size) => { setRewardPageSize(size); setRewardPage(1); }} />
    </section>

    <section className="admin-reward-section">
      <header className="admin-reward-section-header"><div className="admin-reward-section-title"><span><History size={19} /></span><div><h2>Redemption History</h2><p>Record of all redeemed rewards.</p></div></div><div className="admin-reward-filters"><label className="admin-reward-search"><Search size={14} /><input type="search" aria-label="Search redemption history" placeholder="Search history..." value={redemptionSearch} onChange={(event) => { setRedemptionSearch(event.target.value); setRedemptionPage(1); }} /></label><label className="admin-reward-shop-filter"><Store size={14} /><select aria-label="Filter redemption history by shop" value={redemptionShop} onChange={(event) => { setRedemptionShop(event.target.value); setRedemptionPage(1); }}><option value="">All Shops</option>{shopOptions.map((shop) => <option key={shop._id} value={shop._id}>{shop.name}</option>)}</select></label></div></header>
      {(redemptions.data?.items?.length ?? 0) > 0 && <DataTable compact bare wrapperClassName="admin-reward-table-scroll" tableClassName="admin-reward-table" columns={["Shop", "Customer", "Offer", "Redeemed On"]} rows={(redemptions.data?.items ?? []).map((item) => [<span className="admin-reward-cell"><Store size={13} />{item.shopId?.name || "—"}</span>, <span className="admin-reward-cell"><UserRound size={13} />{item.customerId?.name || "—"}</span>, <span className="admin-reward-cell"><Ticket size={13} />{item.offerId?.title || "—"}</span>, <span className="admin-reward-cell admin-reward-date"><CalendarDays size={13} />{formatDate(item.redeemedAt)}</span>])} />}
      {redemptions.isLoading ? <div className="admin-reward-message">Loading redemption history...</div> : redemptions.isError ? <div className="admin-reward-message is-error">Couldn't load redemption history.</div> : !redemptions.data?.items.length ? <div className="admin-reward-message">No redemptions found.</div> : null}
      <DataPagination page={redemptionPage} pageCount={redemptions.data?.pages ?? 1} pageSize={redemptionPageSize} itemLabel="Redemptions" onPageChange={setRedemptionPage} onPageSizeChange={(size) => { setRedemptionPageSize(size); setRedemptionPage(1); }} />
    </section>
  </div>;
}
