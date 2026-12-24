import { useState } from "react";
import { Link } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  Search,
  Plus,
  Store,
  UserRound,
  MapPin,
  Check,
  X,
  Ban,
} from "lucide-react";

import shopAdminHero from "../../assets/shopadmin-hero.png";
import { api, apiError } from "../../services/api";

function useList(
  key: string,
  url: string,
  params?: Record<string, string>
) {
  return useQuery({
    queryKey: [key, params],
    queryFn: async () =>
      (await api.get(url, { params })).data.data,
  });
}

export function AdminShops() {
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");

  const query = useList("admin-shops", "/admin/shops", {
    search,
    status,
    limit: "50",
  });

  const client = useQueryClient();

  async function act(
    id: string,
    action: "approve" | "reject" | "delete"
  ) {
    try {
      if (action === "delete") {
        await api.delete(`/admin/shops/${id}`);
      } else {
        await api.post(
          `/admin/shops/${id}/${action}`,
          action === "reject"
            ? { reason: "Rejected by administrator" }
            : {}
        );
      }

      toast.success("Shop updated");

      client.invalidateQueries({
        queryKey: ["admin-shops"],
      });
    } catch (error) {
      toast.error(apiError(error));
    }
  }

  return (
    <div className="min-h-full space-y-5 pb-8">

      {/* Page Hero */}
      <section className="relative isolate flex min-h-[150px] items-center overflow-hidden rounded-[22px] border border-purple-100 bg-gradient-to-r from-[#fff4fc] via-[#f9e9ff] to-[#f3dcff] px-7 py-6 shadow-[0_8px_25px_rgba(126,34,206,0.07)] sm:px-9">

        <div className="relative z-10 max-w-[58%]">
          <p className="mb-2 text-xs font-extrabold uppercase tracking-[0.12em] text-[#c02691]">
            Loyalty Rewards
          </p>

          <h1 className="text-[28px] font-extrabold leading-tight tracking-tight text-[#291044] sm:text-[32px]">
            Shops
          </h1>

          <p className="mt-2 text-sm font-medium text-[#5d496d] sm:text-base">
            Approve, edit, and deactivate shops.
          </p>
        </div>

        <img
          src={shopAdminHero}
          alt="Shop illustration"
          className="pointer-events-none absolute bottom-0 right-5 z-0 h-[135px] w-[39%] object-contain object-bottom sm:right-10 sm:h-[150px]"
        />
      </section>

      {/* Search and Filters */}
      <section className="flex flex-wrap items-center gap-3 rounded-[20px] border border-white bg-white/85 p-3.5 shadow-[0_7px_20px_rgba(126,34,206,0.08)]">

        <div className="relative w-full max-w-[350px]">
          <Search
            size={19}
            className="absolute left-4 top-1/2 -translate-y-1/2 text-[#71358b]"
          />

          <input
            type="text"
            placeholder="Search shops..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="h-[48px] w-full rounded-[15px] border border-[#e4c9ed] bg-white pl-12 pr-4 text-sm text-[#321044] outline-none transition placeholder:text-[#898092] focus:border-[#a21caf] focus:ring-2 focus:ring-purple-100"
          />
        </div>

        <select
          value={status}
          onChange={(e) => setStatus(e.target.value)}
          className="h-[48px] w-full max-w-[270px] rounded-[15px] border border-[#e4c9ed] bg-white px-4 text-sm font-medium text-[#321044] outline-none focus:border-[#a21caf] focus:ring-2 focus:ring-purple-100"
        >
          <option value="">All statuses</option>
          <option value="active">Active</option>
          <option value="pending">Pending</option>
          <option value="inactive">Inactive</option>
          <option value="rejected">Rejected</option>
        </select>

        <Link
          to="/admin/shops/add"
          className="ml-auto inline-flex h-[48px] shrink-0 items-center justify-center gap-2 rounded-[15px] bg-gradient-to-r from-[#8420a0] to-[#65117f] px-6 text-sm font-bold text-white shadow-[0_5px_12px_rgba(126,34,206,0.2)] transition hover:-translate-y-0.5 hover:shadow-lg"
        >
          <Plus size={21} />
          Add shop
        </Link>
      </section>

      {/* Shops Table */}
      <section className="overflow-hidden rounded-[21px] border border-purple-100 bg-white/90 shadow-[0_8px_24px_rgba(126,34,206,0.09)]">

        {query.isLoading ? (
          <div className="space-y-4 p-6">
            <div className="h-10 animate-pulse rounded-xl bg-purple-50" />
            <div className="h-16 animate-pulse rounded-xl bg-purple-50" />
          </div>
        ) : query.isError ? (
          <div className="p-8 text-center text-sm font-medium text-red-600">
            {apiError(query.error)}
          </div>
        ) : query.data?.items?.length ? (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[900px] border-collapse text-left">

              <thead>
                <tr className="bg-[#f4ddfb] text-[12px] font-extrabold uppercase tracking-wide text-[#8516a0]">
                  <th className="px-7 py-5">Shop</th>
                  <th className="px-5 py-5">Owner</th>
                  <th className="px-5 py-5">City</th>
                  <th className="px-5 py-5">Status</th>
                  <th className="px-5 py-5">Actions</th>
                </tr>
              </thead>

              <tbody>
                {query.data.items.map(
                  (shop: {
                    _id: string;
                    name: string;
                    ownerName: string;
                    city: string;
                    status: string;
                  }) => (
                    <tr
                      key={shop._id}
                      className="border-t border-[#f0e3f4] transition hover:bg-[#fffaff]"
                    >
                      <td className="px-7 py-5">
                        <Link
                          to={`/admin/shops/${shop._id}`}
                          className="flex items-center gap-4 font-bold text-[#321044] hover:text-[#a21caf]"
                        >
                          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[13px] bg-[#f9dafa] text-[#9d1caf]">
                            <Store size={22} />
                          </span>

                          <span className="text-sm">
                            {shop.name}
                          </span>
                        </Link>
                      </td>

                      <td className="px-5 py-5">
                        <div className="flex items-center gap-2.5 text-sm font-medium text-[#50345e]">
                          <UserRound
                            size={21}
                            className="text-[#9415ad]"
                          />
                          {shop.ownerName}
                        </div>
                      </td>

                      <td className="px-5 py-5">
                        <div className="flex items-center gap-2 text-sm font-medium text-[#50345e]">
                          <MapPin
                            size={21}
                            className="text-[#9415ad]"
                          />
                          {shop.city}
                        </div>
                      </td>

                      <td className="px-5 py-5">
                        <span
                          className={`inline-flex items-center gap-2 rounded-full px-3.5 py-2 text-xs font-bold ${
                            shop.status === "active"
                              ? "bg-[#d8f9e8] text-[#07833e]"
                              : shop.status === "pending"
                              ? "bg-amber-100 text-amber-700"
                              : shop.status === "rejected"
                              ? "bg-rose-100 text-rose-700"
                              : "bg-gray-100 text-gray-600"
                          }`}
                        >
                          <span
                            className={`h-2.5 w-2.5 rounded-full ${
                              shop.status === "active"
                                ? "bg-green-600"
                                : shop.status === "pending"
                                ? "bg-amber-500"
                                : shop.status === "rejected"
                                ? "bg-rose-500"
                                : "bg-gray-500"
                            }`}
                          />
                          {shop.status.charAt(0).toUpperCase() +
                            shop.status.slice(1)}
                        </span>
                      </td>

                      <td className="px-5 py-5">
                        <div className="flex items-center gap-2.5">

                          <button
                            type="button"
                            onClick={() => act(shop._id, "approve")}
                            className="inline-flex h-10 items-center gap-2 rounded-[13px] border border-[#eadcf0] bg-white px-4 text-xs font-bold text-[#75168d] shadow-[0_3px_5px_rgba(70,30,90,0.12)] transition hover:bg-purple-50"
                          >
                            <Check size={17} />
                            Approve
                          </button>

                          <button
                            type="button"
                            onClick={() => act(shop._id, "reject")}
                            className="inline-flex h-10 items-center gap-2 rounded-[13px] border border-[#eadcf0] bg-white px-4 text-xs font-bold text-[#a21caf] shadow-[0_3px_5px_rgba(70,30,90,0.12)] transition hover:bg-rose-50"
                          >
                            <X size={18} />
                            Reject
                          </button>

                          <button
                            type="button"
                            onClick={() => act(shop._id, "delete")}
                            className="inline-flex h-10 items-center gap-2 rounded-[13px] bg-gradient-to-r from-[#f41470] to-[#dc0757] px-4 text-xs font-bold text-white shadow-[0_4px_9px_rgba(225,0,85,0.18)] transition hover:-translate-y-0.5 hover:shadow-md"
                          >
                            <Ban size={17} />
                            Deactivate
                          </button>

                        </div>
                      </td>
                    </tr>
                  )
                )}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="px-6 py-14 text-center">
            <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-purple-100 text-purple-700">
              <Store size={26} />
            </div>

            <h3 className="text-base font-bold text-[#321044]">
              No shops yet
            </h3>

            <p className="mt-1 text-sm text-[#81718c]">
              Create the first shop to start issuing loyalty cards.
            </p>
          </div>
        )}

      </section>
    </div>
  );
}
