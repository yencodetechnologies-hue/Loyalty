
import { useQuery } from "@tanstack/react-query";

import { api } from "../../services/api";
import {
  EmptyState,
  PageHeader,
} from "../../components/ui";
import { DataTable } from "../../components/DataTable";

export function ShopRedemptions() {
  const query = useQuery({
    queryKey: ["shop-redemptions", { limit: "50" }],
    queryFn: async () =>
      (
        await api.get("/shop/redemptions", {
          params: { limit: "50" },
        })
      ).data.data,
  });

  return (
    <div>
      <PageHeader
        title="Redemptions"
        subtitle="Rewards redeemed at this shop."
      />

      {query.data?.items?.length ? (
        <DataTable
          columns={["Customer", "Offer", "When"]}
          rows={query.data.items.map(
            (item: {
              customerId?: { name?: string };
              offerId?: { title?: string };
              redeemedAt: string;
            }) => [
              <span className="font-semibold text-slate-800">
                {item.customerId?.name ?? ""}
              </span>,
              item.offerId?.title ?? "",
              new Date(item.redeemedAt).toLocaleString(),
            ]
          )}
        />
      ) : (
        <EmptyState
          title="No redemptions"
          body="Redeemed rewards appear here."
        />
      )}
    </div>
  );
}
