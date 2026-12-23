import { useEffect, useState, type FormEvent } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Clock3, Copy, Save, Store } from "lucide-react";

import { api, apiError } from "../../services/api";
import {
  Button,
  Card,
  ErrorState,
  Field,
  Input,
  Select,
  Skeleton,
  Textarea,
  fieldLabel,
} from "../../components/ui";

type OpeningHour = {
  day: string;
  open: string;
  close: string;
  closed: boolean;
};

const DAYS = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday",
];

const defaultSchedule: OpeningHour[] = DAYS.map((day) => ({
  day,
  open: "09:00",
  close: "21:00",
  closed: false,
}));

const fieldOrder = [
  "name",
  "ownerName",
  "mobile",
  "email",
  "category",
  "address",
  "city",
  "state",
  "country",
  "status",
  "description",
];

export function ShopProfile() {
  const client = useQueryClient();
  const query = useQuery({
    queryKey: ["shop-profile"],
    queryFn: async () => (await api.get("/shop/profile")).data.data,
  });

  const [form, setForm] = useState<Record<string, string> | null>(null);
  const [schedule, setSchedule] = useState<OpeningHour[]>(defaultSchedule);
  const [savingHours, setSavingHours] = useState(false);

  useEffect(() => {
    if (!query.data) return;

    const savedHours: OpeningHour[] = query.data.openingHours ?? [];
    setSchedule(
      DAYS.map((day) => {
        const saved = savedHours.find((item) => item.day === day);
        return saved
          ? {
              day,
              open: saved.open || "09:00",
              close: saved.close || "21:00",
              closed: saved.closed ?? false,
            }
          : { day, open: "09:00", close: "21:00", closed: false };
      }),
    );
  }, [query.data]);

  if (query.isLoading) return <Skeleton className="h-48" />;
  if (query.isError) return <ErrorState message={apiError(query.error)} />;

  const shop = query.data;
  const values: Record<string, string> = form ?? {
    name: shop.name ?? "",
    ownerName: shop.ownerName ?? "",
    mobile: shop.mobile ?? "",
    email: shop.email ?? "",
    category: shop.category ?? "",
    address: shop.address ?? "",
    city: shop.city ?? "",
    state: shop.state ?? "",
    country: shop.country ?? "",
    status: shop.status === "inactive" ? "inactive" : "active",
    description: shop.description ?? "",
  };

  async function save(event: FormEvent) {
    event.preventDefault();
    try {
      await api.put("/shop/profile", values);
      toast.success("Profile saved");
      await client.invalidateQueries({ queryKey: ["shop-profile"] });
    } catch (error) {
      toast.error(apiError(error));
    }
  }

  async function saveHours(event: FormEvent) {
    event.preventDefault();
    const invalidDay = schedule.find(
      (item) => !item.closed && item.open >= item.close,
    );
    if (invalidDay) {
      toast.error(
        `Closing time must be later than opening time on ${invalidDay.day}`,
      );
      return;
    }

    setSavingHours(true);
    try {
      await api.put("/shop/settings", { openingHours: schedule });
      toast.success("Opening hours saved successfully");
      await client.invalidateQueries({ queryKey: ["shop-profile"] });
    } catch (error) {
      toast.error(apiError(error));
    } finally {
      setSavingHours(false);
    }
  }

  async function upload(file?: File) {
    if (!file) return;
    const body = new FormData();
    body.append("logo", file);
    try {
      await api.post("/shop/logo", body);
      toast.success("Logo updated");
      await client.invalidateQueries({ queryKey: ["shop-profile"] });
    } catch (error) {
      toast.error(apiError(error));
    }
  }

  function updateHour(index: number, changes: Partial<OpeningHour>) {
    setSchedule((previous) =>
      previous.map((item, itemIndex) =>
        itemIndex === index ? { ...item, ...changes } : item,
      ),
    );
  }

  function copyToWeekdays() {
    const monday = schedule[0];
    setSchedule((previous) =>
      previous.map((item, index) =>
        index >= 1 && index <= 4
          ? {
              ...item,
              open: monday.open,
              close: monday.close,
              closed: monday.closed,
            }
          : item,
      ),
    );
    toast.success("Monday's hours copied to weekdays");
  }

  function updateField(key: string, value: string) {
    setForm({ ...values, [key]: value });
  }

  return (
    <div className="mx-auto w-full max-w-[1500px] space-y-5 pb-6 text-[#32113f]">
      {/* Page heading */}
      <div className="relative isolate overflow-hidden rounded-[26px] border border-[#f0d7f7] bg-gradient-to-r from-[#f8e8fc] via-[#fceefa] to-[#fff0f6] px-6 py-5 sm:px-8">
        <div className="pointer-events-none absolute -right-2 -top-12 h-44 w-[390px] rounded-full bg-[#efd0fa]/70 blur-2xl" />
        <div className="pointer-events-none absolute right-28 top-12 h-24 w-48 rounded-full bg-[#e9c4f5]/60 blur-xl" />
        <div className="relative z-10 max-w-3xl">
          <p className="text-[11px] font-extrabold uppercase tracking-[0.16em] text-[#c026a5]">
            Loyalty Rewards
          </p>
          <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-[#32113f] sm:text-[30px]">
            Shop Profile
          </h1>
          <p className="mt-1 text-sm font-medium text-[#765184]">
            Manage your shop details, contact information and operating hours.
          </p>
        </div>
        <div className="pointer-events-none absolute bottom-0 right-7 hidden items-end gap-2 opacity-90 sm:flex">
          <div className="h-14 w-20 rounded-t-[40px] bg-[#e9c4f5]" />
          <div className="relative h-[74px] w-[88px] rounded-t-xl bg-[#a51bb7] shadow-lg">
            <div className="absolute -top-3 left-0 flex h-5 w-full overflow-hidden rounded-t-xl">
              <span className="w-1/3 bg-[#ec4cae]" />
              <span className="w-1/3 bg-white" />
              <span className="w-1/3 bg-[#ec4cae]" />
            </div>
            <div className="absolute bottom-0 left-8 h-9 w-4 rounded-t-md bg-[#f5d8fb]" />
          </div>
          <div className="mb-1 h-16 w-3 rotate-[-28deg] rounded-full bg-[#e34aab]" />
        </div>
      </div>

      {/* Shop details */}
      <Card className="!rounded-[24px] !border !border-[#f0d9f5] !bg-white/95 !p-4 shadow-[0_8px_24px_rgba(117,55,139,0.08)] sm:!p-5">
        <div className="mb-4 flex items-center gap-3 rounded-2xl border border-[#f1dcf7] bg-gradient-to-r from-[#f9edfc] to-[#fff4f8] p-3">
          {shop.logo ? (
            <img
              src={shop.logo}
              alt="Shop logo"
              className="h-12 w-12 shrink-0 rounded-xl object-cover shadow-sm ring-2 ring-white"
            />
          ) : (
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#f0d5fa] to-[#fce4f2] text-[#9415ad] shadow-sm">
              <Store size={25} />
            </span>
          )}
          <div className="min-w-0">
            <h2 className="truncate text-base font-extrabold text-[#32113f]">
              {shop.name}
            </h2>
            <p className="mt-0.5 text-xs font-medium text-[#80638a]">
              {shop.category} {shop.city ? `· ${shop.city}` : ""}
            </p>
          </div>
        </div>

        <Field label="Shop Logo">
          <Input
            type="file"
            accept="image/*"
            onChange={(event) => upload(event.target.files?.[0])}
            className="file:mr-3 file:rounded-lg file:border-0 file:bg-[#f5e5fb] file:px-3 file:py-1.5 file:font-semibold file:text-[#81129d]"
          />
        </Field>
        <p className="mt-1.5 text-[11px] font-medium text-[#987da2]">
          Upload your shop logo (recommended size: 400 × 400 px).
        </p>

        <form className="mt-4 grid grid-cols-1 gap-x-6 gap-y-2.5 md:grid-cols-2" onSubmit={save}>
          {fieldOrder.map((key) => {
            const value = values[key] ?? "";
            const isDescription = key === "description";
            return (
              <div key={key} className={isDescription ? "md:col-span-2" : "min-w-0"}>
                <Field label={fieldLabel(key)}>
                  {key === "status" ? (
                    <Select
                      value={value}
                      onChange={(event) => updateField(key, event.target.value)}
                      className="!h-10 !rounded-xl !border-[#d9b9e5] !bg-[#fffaff] !text-sm focus:!border-[#a51bb7] focus:!ring-[#efd5f5]"
                    >
                      <option value="active">Active</option>
                      <option value="inactive">Inactive</option>
                    </Select>
                  ) : key === "category" ? (
                    <Select
                      value={value}
                      onChange={(event) => updateField(key, event.target.value)}
                      className="!h-10 !rounded-xl !border-[#d9b9e5] !bg-[#fffaff] !text-sm focus:!border-[#a51bb7] focus:!ring-[#efd5f5]"
                    >
                      {value && <option value={value}>{value}</option>}
                      <option value="Juice">Juice</option>
                      <option value="Cafe">Cafe</option>
                      <option value="Restaurant">Restaurant</option>
                      <option value="Bakery">Bakery</option>
                      <option value="Other">Other</option>
                    </Select>
                  ) : isDescription ? (
                    <Textarea
                      value={value}
                      onChange={(event) => updateField(key, event.target.value)}
                      rows={2}
                      className="!min-h-[68px] !rounded-xl !border-[#d9b9e5] !bg-[#fffaff] !text-sm focus:!border-[#a51bb7] focus:!ring-[#efd5f5]"
                    />
                  ) : (
                    <Input
                      value={value}
                      onChange={(event) => updateField(key, event.target.value)}
                      className="!h-10 !rounded-xl !border-[#d9b9e5] !bg-[#fffaff] !text-sm focus:!border-[#a51bb7] focus:!ring-[#efd5f5]"
                    />
                  )}
                </Field>
              </div>
            );
          })}

          <div className="flex justify-end pt-1 md:col-span-2">
            <Button
              type="submit"
              className="h-10 !rounded-full !bg-gradient-to-r !from-[#8500a8] !to-[#d51a9c] !px-6 !text-white shadow-[0_5px_12px_rgba(151,20,171,0.22)] hover:!brightness-105"
            >
              <Save size={16} />
              Save Profile
            </Button>
          </div>
        </form>
      </Card>

      {/* Opening hours */}
      <Card className="!rounded-[24px] !border !border-[#f0d9f5] !bg-white/95 !p-4 shadow-[0_8px_24px_rgba(117,55,139,0.08)] sm:!p-5">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-gradient-to-r from-[#f8eafb] to-[#fff2f8] px-3 py-2.5">
          <div className="flex items-center gap-3">
            <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-[#f0d5fa] to-[#fce4f2] text-[#9415ad]">
              <Clock3 size={24} />
            </span>
            <div>
              <h2 className="text-base font-extrabold text-[#32113f]">Opening Hours</h2>
              <p className="mt-0.5 text-xs font-medium text-[#80638a]">
                Set your shop’s opening and closing hours for each day.
              </p>
            </div>
          </div>
          <Button
            type="button"
            variant="secondary"
            onClick={copyToWeekdays}
            className="!h-9 !rounded-full !border-[#dfb9eb] !bg-white !px-4 !text-xs !font-bold !text-[#74118f] hover:!bg-[#fbf2fd]"
          >
            <Copy size={15} />
            Copy to weekdays
          </Button>
        </div>

        <form onSubmit={saveHours}>
          <div className="divide-y divide-[#f0e1f4]">
            {schedule.map((item, index) => (
              <div
                key={item.day}
                className="grid grid-cols-1 gap-2.5 py-2.5 sm:grid-cols-[minmax(150px,0.9fr)_minmax(0,1fr)_minmax(0,1fr)] sm:items-center sm:gap-4"
              >
                <div className="flex items-center gap-3">
                  <input
                    type="checkbox"
                    checked={!item.closed}
                    onChange={(event) => updateHour(index, { closed: !event.target.checked })}
                    aria-label={`${item.day} open`}
                    className="h-[18px] w-[18px] rounded accent-[#a000bd]"
                  />
                  <span className="text-sm font-bold text-[#351542]">{item.day}</span>
                  {item.closed && <span className="text-xs font-medium text-[#a28eaa]">Closed</span>}
                </div>

                {item.closed ? (
                  <div className="sm:col-span-2">
                    <span className="text-sm font-medium text-[#a28eaa]">Closed all day</span>
                  </div>
                ) : (
                  <>
                    <label className="grid grid-cols-[48px_minmax(0,1fr)] items-center gap-2">
                      <span className="text-xs font-semibold text-[#765c80]">Opens</span>
                      <Input
                        type="time"
                        value={item.open}
                        onChange={(event) => updateHour(index, { open: event.target.value })}
                        className="!h-9 !rounded-xl !border-[#d9b9e5] !bg-[#fffaff] !text-sm"
                      />
                    </label>
                    <label className="grid grid-cols-[48px_minmax(0,1fr)] items-center gap-2">
                      <span className="text-xs font-semibold text-[#765c80]">Closes</span>
                      <Input
                        type="time"
                        value={item.close}
                        onChange={(event) => updateHour(index, { close: event.target.value })}
                        className="!h-9 !rounded-xl !border-[#d9b9e5] !bg-[#fffaff] !text-sm"
                      />
                    </label>
                  </>
                )}
              </div>
            ))}
          </div>

          <div className="mt-3 flex justify-end border-t border-[#f0e1f4] pt-4">
            <Button
              type="submit"
              disabled={savingHours}
              className="h-10 !rounded-full !bg-gradient-to-r !from-[#8500a8] !to-[#d51a9c] !px-6 !text-white shadow-[0_5px_12px_rgba(151,20,171,0.22)] hover:!brightness-105"
            >
              <Save size={16} />
              {savingHours ? "Saving..." : "Save Opening Hours"}
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
}
