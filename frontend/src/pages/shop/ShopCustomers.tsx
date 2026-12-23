
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";

import { api } from "../../services/api";
import {
  EmptyState,
  Input,
  PageHeader,
  StatusBadge,
  Toolbar,
} from "../../components/ui";
import { DataTable } from "../../components/DataTable";

export function ShopCustomers() {
  const [search, setSearch] = useState("");

  const query = useQuery({
    queryKey: ["shop-customers", { search, limit: "50" }],
    queryFn: async () =>
      (
        await api.get("/shop/customers", {
          params: { search, limit: "50" },
        })
      ).data.data,
  });

  return (
    <div>
      <PageHeader
        title="Customers"
        subtitle="Customers who have earned progress at this shop."
      />

      <Toolbar>
        <Input
          className="max-w-xs"
          placeholder="Search customers"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </Toolbar>

      {query.data?.items?.length ? (
        <DataTable
          columns={["Name", "Mobile", "Status"]}
          rows={query.data.items.map(
            (item: {
              name: string;
              mobile: string;
              status: string;
            }) => [
              <span className="font-semibold text-slate-800">
                {item.name}
              </span>,
              item.mobile,
              <StatusBadge status={item.status} />,
            ]
          )}
        />
      ) : (
        <EmptyState
          title="No customers yet"
          body="Customers appear after their first stamp at this shop."
        />
      )}
    </div>
  );
}
