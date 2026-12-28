
import { useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { ArrowLeft } from "lucide-react";
import { ShopAddressField } from "../../components/ShopAddressField";
import type { ShopLocation } from "../../components/ShopLocationPicker";

import { api, apiError } from "../../services/api";
import {
  Button,
  Card,
  Field,
  Input,
  PageHeader,
  Select,
  Textarea,
} from "../../components/ui";

const emptyShop = {
  name: "",
  ownerName: "",
  mobile: "",
  email: "",
  password: "",
  category: "Juice",
  address: "",
  city: "",
  state: "",
  country: "India",
  location: null as ShopLocation | null,
  description: "",
  status: "active",
};

export function AdminShopForm() {
  const navigate = useNavigate();

  const [form, setForm] = useState(emptyShop);
  const [saving, setSaving] = useState(false);

  function set(key: string, value: string) {
    setForm((current) => ({
      ...current,
      [key]: value,
    }));
  }

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setSaving(true);

    try {
      const payload = {
        ...form,
        password: form.password || undefined,
        location: form.location ?? undefined,
      };

      const res = await api.post("/admin/shops", payload);

      if (res.data.data.inviteToken) {
        toast.success(
          `Invitation token: ${res.data.data.inviteToken}`
        );
      } else {
        toast.success("Shop created");
      }

      navigate(`/admin/shops/${res.data.data.shop._id}`);
    } catch (error) {
      toast.error(apiError(error));
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="w-full min-w-0 space-y-5">

      {/* Back button */}
      <button
        type="button"
        onClick={() => navigate(-1)}
        className="inline-flex h-9 items-center gap-2 rounded-lg border border-purple-200 bg-white px-4 text-sm font-semibold text-[#81249c] shadow-sm transition hover:bg-purple-50"
      >
        <ArrowLeft size={17} />
      </button>

      <PageHeader
        title="Add shop"
        subtitle="Create a shop and its owner account. Leave the password blank to issue an invitation."
      />

      {/* Shop form */}
      <Card>
        <h2 className="mb-5 font-semibold text-[#321044]">
          Shop and owner details
        </h2>

        <form
          className="grid gap-4 md:grid-cols-2"
          onSubmit={onSubmit}
        >
          <Field label="Shop name">
            <Input
              value={form.name}
              onChange={(e) => set("name", e.target.value)}
              required
            />
          </Field>

          <Field label="Owner name">
            <Input
              value={form.ownerName}
              onChange={(e) => set("ownerName", e.target.value)}
              required
            />
          </Field>

          <Field label="Mobile">
            <Input
              value={form.mobile}
              onChange={(e) => set("mobile", e.target.value)}
              required
            />
          </Field>

          <Field label="Email">
            <Input
              type="email"
              value={form.email}
              onChange={(e) => set("email", e.target.value)}
              required
            />
          </Field>

          <Field label="Password">
            <Input
              type="password"
              value={form.password}
              onChange={(e) => set("password", e.target.value)}
            />
          </Field>

          <Field label="Category">
            <Input
              value={form.category}
              onChange={(e) => set("category", e.target.value)}
              required
            />
          </Field>

          <Field label="Shop address">
            <ShopAddressField
              value={form.address}
              location={form.location}
              onAddressChange={(address) => set("address", address)}
              onLocationChange={(location) => setForm((current) => ({ ...current, location }))}
            />
          </Field>

          <Field label="City">
            <Input
              value={form.city}
              onChange={(e) => set("city", e.target.value)}
              required
            />
          </Field>

          <Field label="State">
            <Input
              value={form.state}
              onChange={(e) => set("state", e.target.value)}
              required
            />
          </Field>

          <Field label="Country">
            <Input
              value={form.country}
              onChange={(e) => set("country", e.target.value)}
              required
            />
          </Field>

          <Field label="Status">
            <Select
              value={form.status}
              onChange={(e) => set("status", e.target.value)}
            >
              <option value="active">Active</option>
              <option value="pending">Pending</option>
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

          {/* Submit button */}
          <div className="md:col-span-2">
            <Button
              type="submit"
              disabled={saving}
              className="!h-10 !rounded-xl !border-0 !bg-gradient-to-r !from-[#a20bb5] !to-[#7600a8] !px-6 !font-semibold !text-white !shadow-[0_4px_10px_rgba(126,20,160,0.20)] hover:!brightness-110"
            >
              {saving ? "Saving..." : "Create shop"}
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
}
