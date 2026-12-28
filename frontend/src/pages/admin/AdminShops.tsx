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
  Ban,
} from "lucide-react";
import { SearchField } from "../../components/ui";

import { api, apiError } from "../../services/api";
import { PageHeader } from "../../components/ui";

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

  async function setShopActive(id: string, active: boolean) {
    try {
      if (active) {
        await api.post(`/admin/shops/${id}/approve`);
      } else {
        await api.delete(`/admin/shops/${id}`);
      }

      toast.success(active ? "Shop activated" : "Shop deactivated");

      client.invalidateQueries({
        queryKey: ["admin-shops"],
      });
    } catch (error) {
      toast.error(apiError(error));
    }
  }

  return (
    <div className="min-h-full space-y-5 pb-2">

      <PageHeader
        title="Shops"
        subtitle="Manage, edit, and deactivate shops."
      />

      {/* Search and Filters */}
      <section className="flex flex-wrap items-center gap-3 rounded-[20px] border border-white bg-white/85 p-3.5 shadow-[0_7px_20px_rgba(126,34,206,0.08)]">

        <SearchField
            icon={<Search size={19} />}
            wrapperClassName="w-full max-w-[350px]"
            iconClassName="text-[#71358b]"
            placeholder="Search shops..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="h-[48px] w-full rounded-[15px] border border-[#e4c9ed] bg-white pl-12 pr-4 text-sm text-[#321044] outline-none transition placeholder:text-[#898092] focus:border-[#a21caf] focus:ring-2 focus:ring-purple-100"
          />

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
          className="ml-0 inline-flex h-[48px] shrink-0 items-center justify-center gap-2 rounded-[15px] bg-gradient-to-r from-[#8420a0] to-[#65117f] px-6 text-sm font-bold text-white shadow-[0_5px_12px_rgba(126,34,206,0.2)] transition hover:-translate-y-0.5 hover:shadow-lg sm:ml-auto"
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

                          {shop.status === "active" ? (
                            <button
                              type="button"
                              onClick={() => setShopActive(shop._id, false)}
                              className="inline-flex h-10 items-center gap-2 rounded-[13px] bg-gradient-to-r from-[#f41470] to-[#dc0757] px-4 text-xs font-bold text-white shadow-[0_4px_9px_rgba(225,0,85,0.18)] transition hover:-translate-y-0.5 hover:shadow-md"
                            >
                              <Ban size={17} />
                              Deactivate
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setShopActive(shop._id, true)}
                              className="inline-flex h-10 items-center gap-2 rounded-[13px] bg-gradient-to-r from-[#159447] to-[#08763a] px-4 text-xs font-bold text-white shadow-[0_4px_9px_rgba(10,120,60,0.18)] transition hover:-translate-y-0.5 hover:shadow-md"
                            >
                              <Store size={17} />
                              Activate
                            </button>
                          )}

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
