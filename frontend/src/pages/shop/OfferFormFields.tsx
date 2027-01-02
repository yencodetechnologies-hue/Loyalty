
import type { Dispatch, SetStateAction } from "react";

import {
  Field,
  Input,
  Select,
  Textarea,
} from "../../components/ui";

export type OfferForm = Record<string, string>;

const toLocalDateTime = (date: Date) => {
  const local = new Date(date.getTime() - date.getTimezoneOffset() * 60_000);
  return local.toISOString().slice(0, 16);
};

type OfferFormFieldsProps = {
  form: OfferForm;
  setForm:
    | Dispatch<SetStateAction<OfferForm>>
    | ((value: OfferForm) => void);
};

export function OfferFields({
  form,
  setForm,
}: OfferFormFieldsProps) {
  const set = (key: string, value: string) =>
    setForm({ ...form, [key]: value });

  return (
    <div className="grid gap-4 md:grid-cols-2">
      <Field label="Title">
        <Input
          value={form.title}
          onChange={(e) => set("title", e.target.value)}
          required
        />
      </Field>

      <Field label="Reward type">
        <Input
          value={form.rewardType === "spend" ? "Spend" : "Stamps"}
          readOnly
        />
      </Field>

      <Field label="Required stamps">
        <Input
          type="number"
          min="1"
          max="100"
          step="1"
          className="offer-count-input"
          value={form.requiredStamps}
          onChange={(e) => set("requiredStamps", e.target.value)}
          onWheel={(event) => event.currentTarget.blur()}
          required
        />
      </Field>

      <Field label="Reward">
        <Input
          value={form.rewardDescription}
          onChange={(e) =>
            set("rewardDescription", e.target.value)
          }
          required
        />
      </Field>

      <Field label="Reward quantity">
        <Input
          type="number"
          min="1"
          step="1"
          className="offer-count-input"
          value={form.rewardQuantity}
          onChange={(e) => set("rewardQuantity", e.target.value)}
          onWheel={(event) => event.currentTarget.blur()}
          required
        />
      </Field>

      <Field label="Starts at">
        <Input
          type="datetime-local"
          value={form.startDate}
          onChange={(e) => set("startDate", e.target.value)}
          required
        />
      </Field>

      <Field label="Expires at">
        <Input
          type="datetime-local"
          value={form.expiryDate}
          onChange={(e) => set("expiryDate", e.target.value)}
          required
        />
      </Field>

      <Field label="Maximum redemptions">
        <Input
          type="number"
          min="1"
          step="1"
          value={form.maxRedemptions}
          onChange={(e) =>
            set("maxRedemptions", e.target.value)
          }
          onWheel={(event) => event.currentTarget.blur()}
        />
      </Field>

      <Field label="Status">
        <Select
          value={form.status}
          onChange={(e) => set("status", e.target.value)}
        >
          <option value="active">Active</option>
          <option value="draft">Draft</option>
          <option value="inactive">Inactive</option>
        </Select>
      </Field>

      <div className="md:col-span-2">
        <Field label="Description">
          <Textarea
            value={form.description}
            onChange={(e) => set("description", e.target.value)}
          />
        </Field>
      </div>

      <label className="panel-3d flex items-center gap-2 rounded-xl px-3 py-2 text-sm font-medium text-slate-700">
        <input
          type="checkbox"
          checked={form.repeatable === "true"}
          onChange={(e) =>
            set(
              "repeatable",
              e.target.checked ? "true" : "false"
            )
          }
        />
        Repeat after redemption
      </label>
    </div>
  );
}

export function offerPayload(form: OfferForm) {
  return {
    title: form.title,
    description: form.description,
    rewardType: form.rewardType,
    requiredStamps: Number(form.requiredStamps),
    rewardDescription: form.rewardDescription,
    rewardQuantity: Number(form.rewardQuantity || 1),
    startDate: new Date(form.startDate).toISOString(),
    expiryDate: new Date(form.expiryDate).toISOString(),
    maxRedemptions: form.maxRedemptions
      ? Number(form.maxRedemptions)
      : undefined,
    status: form.status,
    repeatable: form.repeatable === "true",
  };
}

export const blankOffer: OfferForm = {
  title: "Buy 5 Juices, Get 1 Free",
  description: "",
  rewardType: "stamps",
  requiredStamps: "5",
  rewardDescription: "1 Free Juice",
  rewardQuantity: "1",
  startDate: toLocalDateTime(new Date()),
  expiryDate: toLocalDateTime(new Date(Date.now() + 90 * 86400000)),
  maxRedemptions: "",
  status: "active",
  repeatable: "true",
};
