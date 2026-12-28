
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { api, apiError } from "../../services/api";
import {
  Badge,
  Button,
  EmptyState,
  PageHeader,
} from "../../components/ui";
import { DataTable } from "../../components/DataTable";

export function ShopCards() {
  const client = useQueryClient();

  const query = useQuery({
    queryKey: ["shop-cards", { limit: "50" }],
    queryFn: async () =>
      (
        await api.get("/shop/loyalty-cards", {
          params: { limit: "50" },
        })
      ).data.data,
  });

  async function adjust(id: string) {
    const stamps = window.prompt("Set stamp count");
    const reason = window.prompt(
      "Reason for this audited adjustment"
    );

    if (stamps == null || !reason) return;

    try {
      await api.post(`/shop/loyalty-cards/${id}/adjust`, {
        stamps: Number(stamps),
        reason,
      });

      toast.success("Adjustment recorded");
      client.invalidateQueries({ queryKey: ["shop-cards"] });
    } catch (error) {
      toast.error(apiError(error));
    }
  }

  return (
    <div>
      <PageHeader
        title="Loyalty cards"
        subtitle="Progress stays server-calculated. Adjustments require a reason and are audited."
      />

      {query.data?.items?.length ? (
        <DataTable
          columns={["Customer", "Offer", "Stamps", "Cycle", "Actions"]}
          rows={query.data.items.map(
            (item: {
              _id: string;
              currentStamps: number;
              cycle: number;
              customerId?: { name?: string };
              offerId?: { title?: string };
            }) => [
              <span className="font-semibold text-slate-800">
                {item.customerId?.name ?? ""}
              </span>,
              item.offerId?.title ?? "",
              <Badge tone="green">{item.currentStamps}</Badge>,
              item.cycle,
              <Button
                variant="secondary"
                className="px-3 py-1.5"
                onClick={() => adjust(item._id)}
              >
                Adjust
              </Button>,
            ]
          )}
        />
      ) : (
        <EmptyState
          title="No loyalty cards"
          body="A card is created when a customer receives the first stamp."
        />
      )}
    </div>
  );
}
