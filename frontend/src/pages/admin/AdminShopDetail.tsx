
import { useState } from "react";
import { useParams } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Users, Ticket, Receipt } from "lucide-react";

import { api, apiError } from "../../services/api";
import {
  Button,
  Card,
  ErrorState,
  Field,
  Input,
  PageHeader,
  Select,
  Skeleton,
  StatCard,
  StatusBadge,
  Textarea,
  fieldLabel,
} from "../../components/ui";

export function AdminShopDetail() {
  const { id } = useParams();

  const query = useQuery({
    queryKey: ["admin-shop", id],
    queryFn: async () =>
      (await api.get(`/admin/shops/${id}`)).data.data,
  });

  const client = useQueryClient();

  const [form, setForm] = useState<Record<string, string> | null>(
    null
  );

  if (query.isLoading) {
    return <Skeleton className="h-48" />;
  }

  if (query.isError) {
    return <ErrorState message={apiError(query.error)} />;
  }

  const shop = query.data.shop;

  const values = form ?? {
    name: shop.name,
    ownerName: shop.ownerName,
    mobile: shop.mobile,
    email: shop.email,
    category: shop.category,
    address: shop.address,
    city: shop.city,
    state: shop.state,
    country: shop.country,
    description: shop.description ?? "",
    status: shop.status,
  };

  async function save(event: React.FormEvent) {
    event.preventDefault();

    try {
      await api.put(`/admin/shops/${id}`, values);

      toast.success("Shop saved");

      client.invalidateQueries({
        queryKey: ["admin-shop", id],
      });
    } catch (error) {
      toast.error(apiError(error));
    }
  }

  return (
    <div>
      <PageHeader
        title={shop.name}
        subtitle={`${query.data.stats.customers} customers · ${query.data.stats.offers} offers · ${query.data.stats.transactions} transactions`}
      />

      {/* Shop Statistics */}
      <div className="mb-4 grid gap-4 md:grid-cols-3">
        <StatCard
          label="Customers"
          value={query.data.stats.customers}
          icon={<Users size={18} />}
        />

        <StatCard
          label="Offers"
          value={query.data.stats.offers}
          icon={<Ticket size={18} />}
          accent="amber"
        />

        <StatCard
          label="Transactions"
          value={query.data.stats.transactions}
          icon={<Receipt size={18} />}
          accent="sky"
        />
      </div>

      {/* Shop Details */}
      <Card>
        <div className="mb-4 flex items-center justify-between gap-3">
          <h2 className="font-semibold text-slate-900">
            Shop details
          </h2>

          <StatusBadge status={shop.status} />
        </div>

        <form
          className="grid gap-4 md:grid-cols-2"
          onSubmit={save}
        >
          {Object.entries(values).map(([key, value]) => (
            <Field key={key} label={fieldLabel(key)}>
              {key === "status" ? (
                <Select
                  value={value}
                  onChange={(e) =>
                    setForm({
                      ...values,
                      [key]: e.target.value,
                    })
                  }
                >
                  <option value="active">Active</option>
                  <option value="pending">Pending</option>
                  <option value="inactive">Inactive</option>
                  <option value="rejected">Rejected</option>
                </Select>
              ) : key === "description" ? (
                <Textarea
                  value={value}
                  onChange={(e) =>
                    setForm({
                      ...values,
                      [key]: e.target.value,
                    })
                  }
                />
              ) : (
                <Input
                  value={value}
                  onChange={(e) =>
                    setForm({
                      ...values,
                      [key]: e.target.value,
                    })
                  }
                />
              )}
            </Field>
          ))}

          <div>
            <Button>Save changes</Button>
          </div>
        </form>
      </Card>
    </div>
  );
}
