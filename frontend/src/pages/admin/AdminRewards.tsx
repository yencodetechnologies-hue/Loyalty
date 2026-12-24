
import { useQuery } from "@tanstack/react-query";
import { Gift, Ticket, Star } from "lucide-react";

import { StatusBadge } from "../../components/ui";
import { DataTable } from "../../components/DataTable";
import { api } from "../../services/api";
import adminRewardsImage from "../../assets/adminrewards.png";

function useList(
  key: string,
  url: string,
  params?: Record<string, string>
) {
  return useQuery({
    queryKey: [key, params],
    queryFn: async () => (await api.get(url, { params })).data.data,
  });
}

function getDate(value: unknown): string {
  if (
    typeof value !== "string" &&
    typeof value !== "number" &&
    !(value instanceof Date)
  ) {
    return "—";
  }

  if (!value) return "—";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "—";

  return date.toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function SectionHeading({ title }: { title: string }) {
  return (
    <div className="mb-3">
      <p className="mb-1 text-[11px] font-extrabold uppercase tracking-[0.16em] text-pink-600">
        Loyalty Rewards
      </p>

      <h2 className="text-xl font-bold tracking-tight text-[#32134d] sm:text-2xl">
        {title}
      </h2>
    </div>
  );
}

function RewardEmptyState({
  type,
  title,
  description,
}: {
  type: "reward" | "redemption";
  title: string;
  description: string;
}) {
  return (
    <div className="panel-3d flex min-h-[220px] flex-col items-center justify-center overflow-hidden rounded-[22px] border border-purple-100/80 bg-white px-5 py-8 text-center sm:min-h-[245px]">
      <div className="relative mb-4 flex h-[82px] w-[150px] items-center justify-center">
        <div className="absolute bottom-0 h-12 w-[150px] rounded-full bg-gradient-to-r from-fuchsia-100 via-purple-100 to-fuchsia-100" />

        <div className="relative flex h-[72px] w-[100px] items-center justify-center">
          {type === "reward" ? (
            <>
              <Star
                size={19}
                className="absolute left-1 top-2 fill-amber-300 text-amber-500"
              />

              <Gift
                size={68}
                strokeWidth={1.7}
                className="relative z-10 text-purple-700"
                fill="#d98ae9"
              />
            </>
          ) : (
            <>
              <Ticket
                size={72}
                strokeWidth={1.7}
                className="relative z-10 -rotate-12 text-purple-700"
                fill="#edb8f5"
              />

              <Star
                size={21}
                className="absolute z-20 fill-fuchsia-500 text-purple-800"
              />
            </>
          )}
        </div>

        <span className="absolute right-2 top-1 h-2 w-2 rounded-full bg-fuchsia-400" />
        <span className="absolute left-4 top-3 h-1.5 w-1.5 rounded-full bg-fuchsia-500" />
      </div>

      <h3 className="text-xl font-extrabold tracking-tight text-[#32134d]">
        {title}
      </h3>

      <p className="mt-1.5 max-w-lg text-sm font-medium leading-relaxed text-[#74647b] sm:text-base">
        {description}
      </p>
    </div>
  );
}

export function AdminRewards() {
  const query = useList("admin-rewards", "/admin/rewards", {
    limit: "50",
  });

  const redemptions = useList(
    "admin-redemptions",
    "/admin/redemptions",
    { limit: "50" }
  );

  return (
    <div className="w-full space-y-7">
      {/* Hero banner */}
      <section className="panel-3d relative flex min-h-[145px] items-center overflow-hidden rounded-[20px] border border-purple-100/70 bg-gradient-to-r from-[#fceafa] via-[#f6e3fb] to-[#ebc8fa] px-6 py-6 sm:px-8">
        <div className="relative z-10 max-w-[65%]">
          <p className="mb-1.5 text-[11px] font-extrabold uppercase tracking-[0.16em] text-pink-600 sm:text-xs">
            Loyalty Rewards
          </p>

          <h1 className="text-3xl font-extrabold tracking-tight text-[#32134d] sm:text-[40px]">
            Rewards
          </h1>

          <p className="mt-1 text-sm font-medium text-[#655273] sm:text-base">
            Unlocked rewards and redemption history.
          </p>
        </div>

        {/* Rewards illustration */}
        <div className="pointer-events-none absolute inset-y-0 right-4 flex w-[38%] items-center justify-center sm:right-8">
          <img
            src={adminRewardsImage}
            alt="Gift and rewards illustration"
            className="h-[125px] w-full object-contain object-center sm:h-[145px]"
          />
        </div>
      </section>

      {/* Unlocked rewards */}
      <section>
        {query.data?.items?.length ? (
          <>
            <SectionHeading title="Unlocked rewards" />

            <DataTable
              columns={["Reward", "Shop", "Customer", "Status"]}
              rows={query.data.items.map(
                (item: {
                  title: string;
                  shopId?: { name?: string };
                  customerId?: { name?: string };
                  status: string;
                }) => [
                  item.title,
                  item.shopId?.name ?? "",
                  item.customerId?.name ?? "",
                  <StatusBadge status={item.status} />,
                ]
              )}
            />
          </>
        ) : query.isLoading ? (
          <div className="panel-3d flex min-h-[220px] items-center justify-center rounded-[22px] bg-white">
            <div className="h-8 w-8 animate-spin rounded-full border-4 border-purple-100 border-t-purple-600" />
          </div>
        ) : (
          <RewardEmptyState
            type="reward"
            title="No rewards"
            description="Rewards unlock when a customer reaches an offer threshold."
          />
        )}
      </section>

      {/* Redemption history */}
      <section>
        <SectionHeading title="Redemption history" />

        {redemptions.data?.items?.length ? (
          <DataTable
            columns={["Shop", "Customer", "Offer", "Redeemed"]}
            rows={redemptions.data.items.map(
              (item: {
                shopId?: { name?: string };
                customerId?: { name?: string };
                offerId?: { title?: string };
                redeemedAt?: unknown;
              }) => [
                item.shopId?.name ?? "",
                item.customerId?.name ?? "",
                item.offerId?.title ?? "",
                getDate(item.redeemedAt),
              ]
            )}
          />
        ) : redemptions.isLoading ? (
          <div className="panel-3d flex min-h-[220px] items-center justify-center rounded-[22px] bg-white">
            <div className="h-8 w-8 animate-spin rounded-full border-4 border-purple-100 border-t-purple-600" />
          </div>
        ) : (
          <RewardEmptyState
            type="redemption"
            title="No redemptions"
            description="Redeemed rewards are recorded here."
          />
        )}
      </section>
    </div>
  );
}
