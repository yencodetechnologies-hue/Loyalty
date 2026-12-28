
import { useState, type FormEvent } from "react";
import { useParams } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { api, apiError } from "../../services/api";
import {
  Button,
  Card,
  ErrorState,
  PageHeader,
  Skeleton,
  StatusBadge,
} from "../../components/ui";

import {
  OfferFields,
  offerPayload,
  type OfferForm,
} from "./OfferFormFields";

const toLocalDateTimeInput = (value: string) => {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return new Date(date.getTime() - date.getTimezoneOffset() * 60_000)
    .toISOString()
    .slice(0, 16);
};

export function ShopOfferDetail() {
  const { id } = useParams();
  const client = useQueryClient();

  const query = useQuery({
    queryKey: ["shop-offer", id],
    queryFn: async () =>
      (await api.get(`/shop/offers/${id}`)).data.data,
  });

  const [form, setForm] = useState<OfferForm | null>(null);

  if (query.isLoading) {
    return <Skeleton className="h-48" />;
  }

  if (query.isError) {
    return <ErrorState message={apiError(query.error)} />;
  }

  const offer = query.data;

  const values = form ?? {
    title: offer.title,
    description: offer.description ?? "",
    rewardType: offer.rewardType,
    requiredStamps: String(offer.requiredStamps),
    spendThreshold: String(offer.spendThreshold ?? 0),
    rewardDescription: offer.rewardDescription,
    rewardQuantity: String(offer.rewardQuantity),
    startDate: toLocalDateTimeInput(String(offer.startDate)),
    expiryDate: toLocalDateTimeInput(String(offer.expiryDate)),
    maxRedemptions: offer.maxRedemptions
      ? String(offer.maxRedemptions)
      : "",
    terms: offer.terms ?? "",
    status:
      offer.status === "expired" ? "inactive" : offer.status,
    repeatable: offer.repeatable ? "true" : "false",
  };

  async function save(event: FormEvent) {
    event.preventDefault();

    try {
      await api.put(
        `/shop/offers/${id}`,
        offerPayload(values)
      );

      toast.success("Offer saved");

      client.invalidateQueries({
        queryKey: ["shop-offer", id],
      });
      client.invalidateQueries({
        queryKey: ["shop-offers"],
      });
      client.invalidateQueries({
        queryKey: ["customer-shops"],
      });
    } catch (error) {
      toast.error(apiError(error));
    }
  }

  async function deactivate() {
    try {
      await api.delete(`/shop/offers/${id}`);

      toast.success("Offer deactivated");

      client.invalidateQueries({
        queryKey: ["shop-offer", id],
      });
      client.invalidateQueries({ queryKey: ["shop-offers"] });
      client.invalidateQueries({ queryKey: ["customer-shops"] });
    } catch (error) {
      toast.error(apiError(error));
    }
  }

  async function activate() {
    try {
      await api.put(`/shop/offers/${id}`, { status: "active" });

      toast.success("Offer activated");

      client.invalidateQueries({
        queryKey: ["shop-offer", id],
      });
      client.invalidateQueries({
        queryKey: ["shop-offers"],
      });
      client.invalidateQueries({
        queryKey: ["customer-shops"],
      });
    } catch (error) {
      toast.error(apiError(error));
    }
  }

  return (
    <div>
      <PageHeader
        title={offer.title}
        subtitle="Update offer rules or change whether customers can use this offer."
        action={
          offer.status === "active" ? (
            <Button variant="danger" onClick={deactivate}>
              Deactivate
            </Button>
          ) : (
            <Button
              className="!bg-gradient-to-r !from-purple-600 !to-fuchsia-600 !text-white hover:!from-purple-700 hover:!to-fuchsia-700"
              onClick={activate}
            >
              Activate offer
            </Button>
          )
        }
      />

      <Card>
        <div className="mb-4 flex items-center justify-between gap-3">
          <h2 className="font-semibold text-slate-900">
            Offer details
          </h2>

          <StatusBadge status={offer.status} />
        </div>

        {offer.image ? (
          <img
            src={offer.image}
            alt=""
            className="mb-4 h-28 rounded-2xl object-cover shadow-[0_12px_24px_rgba(126,34,206,0.14)]"
            loading="lazy"
            decoding="async"
          />
        ) : null}

        <form className="space-y-4" onSubmit={save}>
          <OfferFields
            form={values}
            setForm={setForm}
          />

          <Button className="!bg-gradient-to-r !from-purple-600 !to-fuchsia-600 !text-white hover:!from-purple-700 hover:!to-fuchsia-700 shadow-md shadow-purple-200">
            Save offer
          </Button>
        </form>
      </Card>
    </div>
  );
}
