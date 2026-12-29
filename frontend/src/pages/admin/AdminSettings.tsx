import { useState, type FormEvent } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  Settings as SettingsIcon,
  Store,
  Mail,
  Phone,
  QrCode,
  MapPin,
  Save,
  Users,
} from "lucide-react";

import { api, apiError } from "../../services/api";
import {
  EmptyState,
  Field,
  Input,
  PageHeader,
  Skeleton,
} from "../../components/ui";
import { DataTable } from "../../components/DataTable";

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

const iconClass =
  "pointer-events-none absolute left-3 top-1/2 z-20 h-4 w-4 -translate-y-1/2 text-purple-800";

const inputWrapperClass =
  "relative [&_input]:!pl-10 [&_input]:!pr-3";

export function AdminSettings() {
  const client = useQueryClient();

  const query = useQuery({
    queryKey: ["admin-settings"],
    queryFn: async () =>
      (await api.get("/admin/settings")).data.data,
  });

  const owners = useList("admin-owners", "/admin/owners", {
    limit: "20",
  });
  const [form, setForm] = useState<
    Record<string, string | number | boolean> | null
  >(null);

  if (query.isLoading) {
    return <Skeleton className="h-40" />;
  }

  const settings = form ?? query.data?.settings ?? {};

  async function save(event: FormEvent) {
    event.preventDefault();

    try {
      await api.put("/admin/settings", {
        brandName: settings.brandName,
        supportEmail: settings.supportEmail,
        supportPhone: settings.supportPhone,
        qrTtlSeconds: Number(settings.qrTtlSeconds),
        maintenanceMode: Boolean(settings.maintenanceMode),
        defaultCountry: settings.defaultCountry,
      });

      toast.success("Settings saved");

      client.invalidateQueries({
        queryKey: ["admin-settings"],
      });
    } catch (error) {
      toast.error(apiError(error));
    }
  }

  return (
    <div className="mx-auto w-full max-w-[1500px] space-y-4 pb-6">
      <PageHeader
        title="Settings"
        subtitle="Platform identity, QR lifetime, and shop owner access."
      />

      {/* Platform identity */}
      <section className="rounded-2xl border border-purple-100 bg-white/90 p-4 shadow-[0_5px_15px_rgba(126,50,150,0.08)] md:p-5">
        <div className="mb-4 flex items-center gap-2.5">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-fuchsia-100 text-purple-700">
            <SettingsIcon size={19} strokeWidth={2.7} />
          </div>

          <h2 className="text-lg font-extrabold tracking-tight text-[#351044]">
            Platform identity
          </h2>
        </div>

        <form onSubmit={save}>
          <div className="grid gap-x-6 gap-y-3 md:grid-cols-2">
            <Field label="Brand name">
              <div className={inputWrapperClass}>
                <Store className={iconClass} />

                <Input
                  value={String(settings.brandName ?? "")}
                  onChange={(e) =>
                    setForm({
                      ...settings,
                      brandName: e.target.value,
                    })
                  }
                />
              </div>
            </Field>

            <Field label="Support email">
              <div className={inputWrapperClass}>
                <Mail className={iconClass} />

                <Input
                  value={String(settings.supportEmail ?? "")}
                  onChange={(e) =>
                    setForm({
                      ...settings,
                      supportEmail: e.target.value,
                    })
                  }
                />
              </div>
            </Field>

            <Field label="Support phone">
              <div className={inputWrapperClass}>
                <Phone className={iconClass} />

                <Input
                  value={String(settings.supportPhone ?? "")}
                  onChange={(e) =>
                    setForm({
                      ...settings,
                      supportPhone: e.target.value,
                    })
                  }
                />
              </div>
            </Field>

            <Field label="QR lifetime (seconds)">
              <div className={inputWrapperClass}>
                <QrCode className={iconClass} />

                <Input
                  type="number"
                  value={String(settings.qrTtlSeconds ?? 60)}
                  onChange={(e) =>
                    setForm({
                      ...settings,
                      qrTtlSeconds: e.target.value,
                    })
                  }
                />
              </div>
            </Field>

            <Field label="Default country">
              <div className={inputWrapperClass}>
                <MapPin className={iconClass} />

                <Input
                  value={String(settings.defaultCountry ?? "")}
                  onChange={(e) =>
                    setForm({
                      ...settings,
                      defaultCountry: e.target.value,
                    })
                  }
                />
              </div>
            </Field>

            <label className="mt-5 flex min-h-9 cursor-pointer items-center gap-2.5 rounded-lg border border-purple-100 bg-fuchsia-50 px-3 text-xs font-semibold text-purple-950">
              <input
                type="checkbox"
                checked={Boolean(settings.maintenanceMode)}
                onChange={(e) =>
                  setForm({
                    ...settings,
                    maintenanceMode: e.target.checked,
                  })
                }
                className="h-4 w-4 accent-purple-700"
              />
              Maintenance mode
            </label>
          </div>

          <button
            type="submit"
            className="mt-4 inline-flex h-9 items-center gap-2 rounded-lg bg-gradient-to-r from-fuchsia-700 to-purple-800 px-4 text-xs font-bold text-white shadow-[0_4px_10px_rgba(126,30,150,0.20)] transition hover:-translate-y-0.5 hover:shadow-md"
          >
            <Save size={15} />
            Save settings
          </button>
        </form>
      </section>

      {/* Shop owners */}
      <section className="rounded-2xl border border-purple-100 bg-white/90 p-4 shadow-[0_5px_15px_rgba(126,50,150,0.08)]">
        <div className="mb-3 flex items-center gap-2.5">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-fuchsia-100 text-purple-700">
            <Users size={19} strokeWidth={2.7} />
          </div>

          <h2 className="text-lg font-extrabold text-[#351044]">
            Shop owners
          </h2>
        </div>

        {owners.data?.items?.length ? (
          <DataTable
            columns={["Name", "Email", "Mobile", "Shop"]}
            rows={owners.data.items.map(
              (item: {
                name: string;
                email: string;
                mobile: string;
                shopId?: { name?: string };
              }) => [
                <span className="font-semibold text-purple-950">
                  {item.name}
                </span>,
                item.email,
                item.mobile,
                item.shopId?.name ?? "",
              ]
            )}
          />
        ) : owners.isLoading ? (
          <div className="py-4">
            <Skeleton className="h-20" />
          </div>
        ) : (
          <EmptyState
            title="No shop owners"
            body="Owners are created together with shops."
          />
        )}
      </section>
    </div>
  );
}
