
import { useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";

import { api, apiError } from "../../services/api";
import {
  Button,
  Card,
  Field,
  Input,
} from "../../components/ui";
import { ShopPageHero } from "../../components/ShopPageHero";

import {
  blankOffer,
  OfferFields,
  offerPayload,
} from "./OfferFormFields";

export function ShopOfferCreate() {
  const navigate = useNavigate();

  const [form, setForm] = useState(blankOffer);
  const [image, setImage] = useState<File | null>(null);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();

    try {
      const created = await api.post(
        "/shop/offers",
        offerPayload(form)
      );

      if (image) {
        const body = new FormData();
        body.append("image", image);

        await api.post(
          `/shop/offers/${created.data.data._id}/image`,
          body
        );
      }

      toast.success("Offer created");

      navigate(`/shop/offers/${created.data.data._id}`);
    } catch (error) {
      toast.error(apiError(error));
    }
  }

  return (
    <div>
      <ShopPageHero
        title="Create offer"
        description="Set up a stamp reward offer for your customers."
      />

      <Card>
        <h2 className="mb-4 font-semibold text-slate-900">
          Offer rules
        </h2>

        <form className="space-y-4" onSubmit={onSubmit}>
          <OfferFields
            form={form}
            setForm={setForm}
          />

          <Field label="Offer image">
            <Input
              type="file"
              accept="image/*"
              onChange={(e) =>
                setImage(e.target.files?.[0] ?? null)
              }
            />
          </Field>

          <Button className="!bg-gradient-to-r !from-purple-600 !to-fuchsia-600 !text-white hover:!from-purple-700 hover:!to-fuchsia-700 shadow-md shadow-purple-200">
            Create offer
          </Button>
        </form>
      </Card>
    </div>
  );
}
