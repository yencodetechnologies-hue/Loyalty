import { useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../../services/api";
import { useQuery } from "@tanstack/react-query";
import { PageHeader, SearchField } from "../../components/ui";

type ShopOffer = {
  _id: string;
  title: string;
  rewardType: string;
  requiredStamps: number;
  status: string;
};

function SearchIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
      <circle cx="10.8" cy="10.8" r="7.2" />
      <path d="m16.2 16.2 4.2 4.2" />
    </svg>
  );
}

function TicketIcon({ className = "h-5 w-5" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={className} fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
      <path d="M4 6.5h16v3a2.5 2.5 0 0 0 0 5v3H4v-3a2.5 2.5 0 0 0 0-5z" />
      <path d="m9 9 6 6m0-6-6 6" />
    </svg>
  );
}

function LayersIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="m12 3 9 5-9 5-9-5z" />
      <path d="m3 12 9 5 9-5M3 16l9 5 9-5" />
    </svg>
  );
}

function UsersIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M16 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
      <circle cx="10" cy="7" r="4" />
      <path d="M20 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75" />
    </svg>
  );
}

function ActivityIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M3 12h4l3-8 4 16 3-8h4" />
    </svg>
  );
}

function DrinkIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
      <path d="M7 8h10l-1 12H8L7 8Z" />
      <path d="M6 8h12M10 5l2-3m2 3 2-2M10 12h4" />
    </svg>
  );
}

export function ShopOffers() {
  const [search, setSearch] = useState("");

  const query = useQuery({
    queryKey: ["shop-offers", { search, limit: "50" }],
    queryFn: async () =>
      (
        await api.get("/shop/offers", {
          params: { search, limit: "50" },
        })
      ).data.data,
  });

  const offers: ShopOffer[] = query.data?.items ?? [];

  return (
    <div className="min-w-0 space-y-4 pb-6">
      <PageHeader title="Offers" subtitle="Loyalty offers for this shop." />

      {/* Search and create action */}
      <section className="flex flex-col gap-3 rounded-[18px] border border-[#f2d9f5] bg-white/90 p-4 shadow-[0_8px_20px_rgba(104,32,128,0.08)] sm:flex-row sm:items-center sm:justify-between sm:px-5 sm:py-4">
        <label className="relative block w-full sm:max-w-[480px]">
          <span className="sr-only">Search offers</span>
          <SearchField
            wrapperClassName="w-full"
            icon={<SearchIcon />}
            iconClassName="left-4 text-[#280d50]"
            type="search"
            placeholder="Search offers..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            className="h-[46px] w-full rounded-[14px] border border-[#ead2f0] bg-white px-4 pl-12 text-sm font-medium text-[#281143] outline-none transition placeholder:text-[#9a8ba8] focus:border-[#b52bd0] focus:ring-2 focus:ring-fuchsia-100"
          />
        </label>

        <Link
          to="/shop/offers/create"
          className="inline-flex h-[44px] shrink-0 items-center justify-center gap-2 rounded-[12px] bg-gradient-to-r from-[#9810c7] to-[#bd00c8] px-4 text-sm font-semibold text-white shadow-[0_5px_12px_rgba(161,0,190,0.18)] transition hover:-translate-y-0.5 hover:from-[#850caf] hover:to-[#a900b5] focus:outline-none focus:ring-2 focus:ring-fuchsia-200"
        >
          <span className="text-xl font-normal leading-none">+</span>
          Create Offer
        </Link>
      </section>

      {/* Offers table */}
      <section className="overflow-hidden rounded-[18px] border border-[#f0d8f4] bg-white/90 p-2 shadow-[0_8px_20px_rgba(104,32,128,0.08)] sm:p-3">
        {query.isLoading ? (
          <div className="flex min-h-36 items-center justify-center text-sm font-semibold text-[#79518a]">
            Loading offers...
          </div>
        ) : query.isError ? (
          <div className="flex min-h-36 flex-col items-center justify-center gap-2 text-center">
            <p className="font-bold text-[#4b185f]">Couldn't load offers</p>
            <p className="text-sm text-[#88768f]">Please refresh the page and try again.</p>
          </div>
        ) : offers.length ? (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] border-separate border-spacing-0 text-left">
              <thead>
                <tr className="bg-gradient-to-r from-[#fbe5fb] to-[#f8e9ff] text-[#4a1268]">
                  <th className="rounded-l-[12px] px-4 py-3 text-xs font-semibold uppercase tracking-wide">
                    <span className="flex items-center gap-3"><TicketIcon /> Title</span>
                  </th>
                  <th className="px-3 py-3 text-xs font-semibold uppercase tracking-wide">
                    <span className="flex items-center gap-2"><LayersIcon /> Type</span>
                  </th>
                  <th className="px-3 py-3 text-xs font-semibold uppercase tracking-wide">
                    <span className="flex items-center gap-2"><UsersIcon /> Required</span>
                  </th>
                  <th className="px-3 py-3 text-xs font-semibold uppercase tracking-wide">
                    <span className="flex items-center gap-2"><ActivityIcon /> Status</span>
                  </th>
                  <th className="rounded-r-[12px] px-3 py-3 text-right text-xs font-semibold uppercase tracking-wide">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody>
                {offers.map((offer) => {
                  const isActive = offer.status?.toLowerCase() === "active";
                  return (
                    <tr key={offer._id} className="group border-b border-[#f4e7f5] text-[#24103f] last:border-0 hover:bg-[#fff9ff]">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          <span className="flex h-[48px] w-[48px] shrink-0 items-center justify-center rounded-[12px] bg-gradient-to-br from-[#fbe1fa] to-[#f8d2f0] text-[#c01691]">
                            <DrinkIcon />
                          </span>
                          <span className="text-sm font-semibold">{offer.title}</span>
                        </div>
                      </td>
                      <td className="px-3 py-3">
                        <span className="inline-flex min-w-[90px] justify-center rounded-full bg-[#f3ddfb] px-3 py-1 text-xs font-semibold text-[#850caf]">
                          {offer.rewardType}
                        </span>
                      </td>
                      <td className="px-3 py-3 text-center text-sm font-medium">
                        {offer.requiredStamps}
                      </td>
                      <td className="px-3 py-3">
                        <span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${
                          isActive
                            ? "bg-[#e2f9e9] text-[#15952e]"
                            : "bg-[#f0edf2] text-[#786d80]"
                        }`}>
                          <span className={`h-2 w-2 rounded-full ${isActive ? "bg-[#12b936]" : "bg-[#9b91a0]"}`} />
                          {offer.status}
                        </span>
                      </td>
                      <td className="px-3 py-3">
                        <div className="flex items-center justify-end gap-2">
                          <Link
                            to={`/shop/offers/${offer._id}`}
                            className="inline-flex h-[38px] items-center justify-center gap-1.5 rounded-[10px] border border-[#edc9f5] px-3 text-xs font-semibold text-[#850caf] transition hover:border-[#c65bdb] hover:bg-[#fcf2ff]"
                          >
                            Open
                            <svg viewBox="0 0 24 24" aria-hidden="true" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round">
                              <path d="M14 4h6v6M20 4l-9 9" />
                              <path d="M18 13v6a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h6" />
                            </svg>
                          </Link>
                          <details className="relative">
                            <summary aria-label={`More actions for ${offer.title}`} className="flex h-[38px] w-[38px] cursor-pointer list-none items-center justify-center rounded-[10px] border border-[#f0def4] text-base font-semibold text-[#4a1268] hover:bg-[#fcf2ff]">
                              ⋮
                            </summary>
                            <div className="absolute right-0 top-[56px] z-20 min-w-36 rounded-xl border border-[#f0d8f4] bg-white p-2 shadow-xl">
                              <Link className="block rounded-lg px-3 py-2 text-sm font-semibold text-[#5b1672] hover:bg-[#fbecff]" to={`/shop/offers/${offer._id}`}>
                                View offer
                              </Link>
                            </div>
                          </details>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="flex min-h-[190px] flex-col items-center justify-center gap-2 px-5 text-center">
            <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#f8e5fb] text-[#a21caf]">
              <TicketIcon />
            </span>
            <h2 className="text-lg font-extrabold text-[#321044]">No offers found</h2>
            <p className="max-w-md text-sm text-[#88768f]">
              {search
                ? "Try another search term or clear your search."
                : "Create a stamp or spend offer to start rewarding customers."}
            </p>
            {!search && (
              <Link
                to="/shop/offers/create"
                className="mt-2 rounded-xl bg-gradient-to-r from-[#9810c7] to-[#bd00c8] px-5 py-3 text-sm font-bold text-white shadow-md"
              >
                Create your first offer
              </Link>
            )}
          </div>
        )}
      </section>
    </div>
  );
}
