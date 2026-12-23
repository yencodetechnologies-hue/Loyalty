
import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  BarChart3,
  Bell,
  Clock3,
  Download,
  Gift,
  QrCode,
  Save,
  Settings as SettingsIcon,
  ShieldCheck,
  SlidersHorizontal,
  Store,
  Ticket,
  Users,
} from "lucide-react";
import { toast } from "sonner";

import settingsHero from "../../assets/settingshero.png";
import { api, apiError } from "../../services/api";
import {
  Button,
  EmptyState,
  ErrorState,
  Field,
  Input,
  Select,
  Skeleton,
} from "../../components/ui";

type SettingsTab =
  | "general"
  | "staff"
  | "notifications"
  | "security"
  | "loyalty"
  | "reports";

type ShopSettingsState = {
  notifications: {
    newCustomer: boolean;
    rewardRedeemed: boolean;
    offerExpiry: boolean;
    dailySummary: boolean;
  };
  loyalty: {
    requirePurchaseConfirmation: boolean;
    allowRewardRedemption: boolean;
    showRewardDetailsToStaff: boolean;
    autoResetAfterRedemption: boolean;
    minimumPurchaseAmount: number;
  };
  qr: {
    tokenValidityMinutes: number;
  };
};

const defaultSettings: ShopSettingsState = {
  notifications: {
    newCustomer: true,
    rewardRedeemed: true,
    offerExpiry: true,
    dailySummary: false,
  },
  loyalty: {
    requirePurchaseConfirmation: true,
    allowRewardRedemption: true,
    showRewardDetailsToStaff: true,
    autoResetAfterRedemption: false,
    minimumPurchaseAmount: 0,
  },
  qr: {
    tokenValidityMinutes: 5,
  },
};

const settingsTabs: {
  id: SettingsTab;
  label: string;
  icon: ReactNode;
}[] = [
  { id: "general", label: "General", icon: <SlidersHorizontal size={19} /> },
  { id: "staff", label: "Staff & Permissions", icon: <Users size={19} /> },
  { id: "notifications", label: "Notifications", icon: <Bell size={19} /> },
  { id: "loyalty", label: "Loyalty & QR", icon: <QrCode size={19} /> },
];

type StaffMember = {
  _id: string;
  userId?: {
    name?: string;
    email?: string;
  };
};

function SectionCard({
  title,
  subtitle,
  icon,
  children,
  className = "",
}: {
  title: string;
  subtitle: string;
  icon: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section
      className={`min-w-0 rounded-2xl border border-[#f0e1f3] bg-white p-6 shadow-[0_5px_20px_rgba(120,70,140,0.06)] ${className}`}
    >
      <div className="mb-5 flex items-center gap-3">
        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-[#f4e2fb] to-[#fce8f2] text-[#9635a9]">
          {icon}
        </div>

        <div className="min-w-0">
          <h2 className="text-lg font-extrabold text-[#392044]">
            {title}
          </h2>
          <p className="mt-1 text-sm leading-5 text-[#927d99]">
            {subtitle}
          </p>
        </div>
      </div>

      {children}
    </section>
  );
}

function Toggle({
  title,
  description,
  checked,
  onChange,
}: {
  title: string;
  description: string;
  checked: boolean;
  onChange: (value: boolean) => void;
}) {
  return (
    <div className="flex items-center justify-between gap-4 border-b border-[#f1e7f3] py-3 last:border-0">
      <div className="min-w-0">
        <p className="text-base font-bold text-[#392044]">{title}</p>
        <p className="mt-0.5 text-sm leading-5 text-[#927d99]">
          {description}
        </p>
      </div>

      <button
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={`relative h-6 w-11 shrink-0 rounded-full transition-colors ${
          checked ? "bg-[#9200b8]" : "bg-[#d9d1dc]"
        }`}
      >
        <span
          className={`absolute top-1 h-4 w-4 rounded-full bg-white shadow transition-all ${
            checked ? "left-6" : "left-1"
          }`}
        />
      </button>
    </div>
  );
}

export function ShopSettings() {
  const client = useQueryClient();

  const [activeTab, setActiveTab] = useState<SettingsTab>("general");

  const [settings, setSettings] =
    useState<ShopSettingsState>(defaultSettings);

  const [member, setMember] = useState({
    name: "",
    mobile: "",
    email: "",
    password: "",
  });

  const query = useQuery({
    queryKey: ["shop-settings"],
    queryFn: async () =>
      (await api.get("/shop/settings")).data.data,
  });

  const staff = useQuery({
    queryKey: ["shop-staff"],
    queryFn: async () =>
      (await api.get("/shop/staff")).data.data,
  });

  useEffect(() => {
    if (!query.data) return;

    setSettings({
      notifications: {
        ...defaultSettings.notifications,
        ...query.data.settings?.notifications,
      },
      loyalty: {
        ...defaultSettings.loyalty,
        ...query.data.settings?.loyalty,
      },
      qr: {
        ...defaultSettings.qr,
        ...query.data.settings?.qr,
      },
    });
  }, [query.data]);

  if (query.isLoading) {
    return <Skeleton className="h-64" />;
  }

  if (query.isError) {
    return <ErrorState message={apiError(query.error)} />;
  }

  function updateNotification(
    key: keyof ShopSettingsState["notifications"],
    value: boolean
  ) {
    setSettings((previous) => ({
      ...previous,
      notifications: {
        ...previous.notifications,
        [key]: value,
      },
    }));
  }

  function updateLoyalty(
    key: keyof ShopSettingsState["loyalty"],
    value: boolean | number
  ) {
    setSettings((previous) => ({
      ...previous,
      loyalty: {
        ...previous.loyalty,
        [key]: value,
      },
    }));
  }

  function updateQR(value: number) {
    setSettings((previous) => ({
      ...previous,
      qr: {
        tokenValidityMinutes: value,
      },
    }));
  }

  async function saveSettings() {
    try {
      await api.put("/shop/settings", {
        settings,
      });

      toast.success("Settings saved successfully");

      await client.invalidateQueries({
        queryKey: ["shop-settings"],
      });
    } catch (error) {
      toast.error(apiError(error));
    }
  }

  async function addStaff(event: FormEvent) {
    event.preventDefault();

    try {
      await api.post("/shop/staff", member);

      toast.success("Staff member added");

      setMember({
        name: "",
        mobile: "",
        email: "",
        password: "",
      });

      await client.invalidateQueries({
        queryKey: ["shop-staff"],
      });
    } catch (error) {
      toast.error(apiError(error));
    }
  }

  return (
    <div className="mx-auto w-full max-w-[1400px] space-y-5 text-[#392044]">

      {/* SETTINGS HERO */}
      <div className="relative min-h-[145px] overflow-hidden rounded-3xl border border-[#f0dff3] bg-gradient-to-r from-[#f4dcfa] via-[#faeafa] to-[#fff0f5] px-6 py-6 sm:px-8">
        <div className="relative z-10 flex min-h-[95px] items-center">
          <div className="flex items-center gap-4">
            <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl border border-white/80 bg-white/75 text-[#8d20a5] shadow-sm">
              <SettingsIcon size={32} />
            </div>

            <div>
              <h1 className="text-2xl font-extrabold tracking-tight text-[#392044] sm:text-3xl">
                Settings
              </h1>
              <p className="mt-1 max-w-xl text-sm text-[#795d83]">
                Manage your shop operations, team, notifications and loyalty preferences.
              </p>
            </div>
          </div>
        </div>

        <img
          src={settingsHero}
          alt=""
          className="pointer-events-none absolute bottom-0 right-0 hidden h-full max-w-[42%] object-contain object-right-bottom sm:block"
        />
      </div>

      {/* SETTINGS TABS */}
      <div className="flex flex-wrap gap-3">
        {settingsTabs.map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            className={`flex min-h-[50px] min-w-[180px] flex-1 items-center justify-center gap-2 rounded-xl border px-5 py-3 text-center text-sm font-bold transition sm:flex-none sm:min-w-[220px] ${
              activeTab === tab.id
                ? "border-[#9200b8] bg-gradient-to-r from-[#9200b8] to-[#b000c8] text-white shadow-md shadow-purple-200"
                : "border-[#eaddec] bg-white text-[#493052] hover:border-[#d7b5e1] hover:bg-[#fcf6fd]"
            }`}
          >
            {tab.icon}
            <span>{tab.label}</span>
          </button>
        ))}
      </div>

      {/* GENERAL */}
      {activeTab === "general" && (
        <div className="space-y-5">
            <SectionCard
              title="Shop Operations"
              subtitle="General preferences for your shop."
              icon={<SettingsIcon size={25} />}
            >
              <Toggle
                title="Require purchase confirmation"
                description="Ask for confirmation before adding a stamp."
                checked={settings.loyalty.requirePurchaseConfirmation}
                onChange={(value) =>
                  updateLoyalty("requirePurchaseConfirmation", value)
                }
              />

              <Toggle
                title="Allow reward redemption"
                description="Enable staff to redeem customer rewards."
                checked={settings.loyalty.allowRewardRedemption}
                onChange={(value) =>
                  updateLoyalty("allowRewardRedemption", value)
                }
              />

              <Toggle
                title="Show reward details to staff"
                description="View reward description and progress while scanning."
                checked={settings.loyalty.showRewardDetailsToStaff}
                onChange={(value) =>
                  updateLoyalty("showRewardDetailsToStaff", value)
                }
              />

              <Toggle
                title="Auto reset after redemption"
                description="Reset progress automatically after the reward is redeemed."
                checked={settings.loyalty.autoResetAfterRedemption}
                onChange={(value) =>
                  updateLoyalty("autoResetAfterRedemption", value)
                }
              />
            </SectionCard>

          <div className="grid items-stretch gap-5 xl:grid-cols-[0.9fr_1fr]">
            <SectionCard
              title="Quick Actions"
              subtitle="Common settings and tools."
              icon={<SlidersHorizontal size={25} />}
            >
              <div className="grid grid-cols-2 gap-3">
                <Link
                  to="/shop/settings"
                  onClick={() => setActiveTab("staff")}
                  className="flex min-h-[125px] flex-col items-center justify-center rounded-2xl bg-gradient-to-br from-[#f4e4fb] to-[#f9eafa] p-4 text-center transition hover:-translate-y-0.5 hover:shadow-md"
                >
                  <Users size={27} className="mb-3 text-[#8c20a7]" />
                  <span className="text-sm font-extrabold text-[#392044]">
                    Manage Staff
                  </span>
                  <span className="mt-1 text-xs text-[#927d99]">
                    Add, edit or remove shop staff
                  </span>
                </Link>

                <Link
                  to="/shop/settings"
                  onClick={() => setActiveTab("notifications")}
                  className="flex min-h-[125px] flex-col items-center justify-center rounded-2xl bg-gradient-to-br from-[#fce5f1] to-[#f9eafa] p-4 text-center transition hover:-translate-y-0.5 hover:shadow-md"
                >
                  <Bell size={27} className="mb-3 text-[#c02a91]" />
                  <span className="text-sm font-extrabold text-[#392044]">
                    Notification Settings
                  </span>
                  <span className="mt-1 text-xs text-[#927d99]">
                    Choose what alerts to receive
                  </span>
                </Link>
              </div>
            </SectionCard>

          <SectionCard
            title="QR & Loyalty Preferences"
            subtitle="Configure QR scanning and loyalty behaviour."
            icon={<QrCode size={25} />}
          >
            <div className="space-y-5">
              <div className="flex flex-col gap-3 border-b border-[#f1e7f3] pb-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="text-sm font-bold text-[#392044]">
                    QR Token Validity
                  </p>
                  <p className="mt-1 text-xs text-[#927d99]">
                    Set how long a scanned QR remains valid.
                  </p>
                </div>

                <div className="w-full sm:w-40">
                  <Select
                    value={String(settings.qr.tokenValidityMinutes)}
                    onChange={(event) =>
                      updateQR(Number(event.target.value))
                    }
                  >
                    <option value="1">1 minute</option>
                    <option value="2">2 minutes</option>
                    <option value="5">5 minutes</option>
                    <option value="10">10 minutes</option>
                    <option value="15">15 minutes</option>
                    <option value="30">30 minutes</option>
                    <option value="60">60 minutes</option>
                  </Select>
                </div>
              </div>

              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="text-sm font-bold text-[#392044]">
                    Minimum Purchase Amount (₹)
                  </p>
                  <p className="mt-1 text-xs text-[#927d99]">
                    Minimum amount to count as a valid purchase.
                  </p>
                </div>

                <div className="w-full sm:w-40">
                  <Input
                    type="number"
                    min="0"
                    value={settings.loyalty.minimumPurchaseAmount}
                    onChange={(event) =>
                      updateLoyalty(
                        "minimumPurchaseAmount",
                        Number(event.target.value)
                      )
                    }
                  />
                </div>
              </div>
            </div>
          </SectionCard>
          </div>
        </div>
      )}

      {/* STAFF & PERMISSIONS */}
      {activeTab === "staff" && (
        <div className="grid items-start gap-5 xl:grid-cols-2">
          <SectionCard
            title="Staff Members"
            subtitle="People currently added to your shop workspace."
            icon={<Users size={25} />}
          >
            {staff.isLoading ? (
              <Skeleton className="h-32" />
            ) : staff.isError ? (
              <ErrorState message={apiError(staff.error)} />
            ) : staff.data?.length ? (
              <div className="space-y-3">
                {staff.data.map((item: StaffMember) => (
                  <div
                    key={item._id}
                    className="flex items-center gap-3 rounded-xl bg-[#fcf7fd] p-3"
                  >
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#f1dafa] to-[#fce4ed] font-bold text-[#8c20a7]">
                      {String(item.userId?.name ?? "S")
                        .slice(0, 1)
                        .toUpperCase()}
                    </div>

                    <div className="min-w-0">
                      <p className="truncate text-sm font-bold text-[#392044]">
                        {item.userId?.name ?? "Staff member"}
                      </p>
                      <p className="truncate text-xs text-[#927d99]">
                        {item.userId?.email ?? ""}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <EmptyState
                title="No staff members yet"
                body="Add a staff member to give them access to your shop workspace."
              />
            )}
          </SectionCard>

          <SectionCard
            title="Add Staff Member"
            subtitle="Create a staff account for your shop."
            icon={<Users size={25} />}
          >
            <form className="space-y-4" onSubmit={addStaff}>
              <Field label="Full name">
                <Input
                  value={member.name}
                  onChange={(event) =>
                    setMember({ ...member, name: event.target.value })
                  }
                  placeholder="Enter staff name"
                  required
                />
              </Field>

              <Field label="Mobile number">
                <Input
                  value={member.mobile}
                  onChange={(event) =>
                    setMember({ ...member, mobile: event.target.value })
                  }
                  placeholder="Enter mobile number"
                  required
                />
              </Field>

              <Field label="Email address">
                <Input
                  type="email"
                  value={member.email}
                  onChange={(event) =>
                    setMember({ ...member, email: event.target.value })
                  }
                  placeholder="Enter email address"
                  required
                />
              </Field>

              <Field label="Password">
                <Input
                  type="password"
                  value={member.password}
                  onChange={(event) =>
                    setMember({ ...member, password: event.target.value })
                  }
                  placeholder="Create a password"
                  required
                />
              </Field>

              <Button className="w-full !bg-gradient-to-r !from-purple-600 !to-fuchsia-600 !text-white">
                Add staff member
              </Button>
            </form>
          </SectionCard>
        </div>
      )}

      {/* NOTIFICATIONS */}
      {activeTab === "notifications" && (
        <div className="grid items-start gap-5 xl:grid-cols-2">
          <SectionCard
            title="Notification Preferences"
            subtitle="Choose which events should generate notifications."
            icon={<Bell size={25} />}
          >
            <Toggle
              title="New customer"
              description="Receive a notification when a new customer joins your shop."
              checked={settings.notifications.newCustomer}
              onChange={(value) =>
                updateNotification("newCustomer", value)
              }
            />

            <Toggle
              title="Reward redeemed"
              description="Get notified when a customer redeems a reward."
              checked={settings.notifications.rewardRedeemed}
              onChange={(value) =>
                updateNotification("rewardRedeemed", value)
              }
            />

            <Toggle
              title="Offer expiry"
              description="Receive reminders about offers approaching their expiry."
              checked={settings.notifications.offerExpiry}
              onChange={(value) =>
                updateNotification("offerExpiry", value)
              }
            />

            <Toggle
              title="Daily summary"
              description="Receive a summary of your shop's daily loyalty activity."
              checked={settings.notifications.dailySummary}
              onChange={(value) =>
                updateNotification("dailySummary", value)
              }
            />
          </SectionCard>

          <SectionCard
            title="Stay Informed"
            subtitle="Keep track of important shop activity."
            icon={<Bell size={25} />}
          >
            <div className="rounded-2xl bg-gradient-to-br from-[#f6e7fb] to-[#fff0f5] p-6">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-white text-[#9b27ad] shadow-sm">
                <Bell size={24} />
              </div>

              <h3 className="mt-4 text-lg font-extrabold text-[#392044]">
                Your alerts, your way
              </h3>

              <p className="mt-2 text-sm leading-6 text-[#927d99]">
                Choose the events that matter to your business.
                Your notification preferences can be updated at any time.
              </p>
            </div>
          </SectionCard>
        </div>
      )}

      {/* SECURITY */}
      {activeTab === "security" && (
        <div className="grid items-start gap-5 xl:grid-cols-2">
          <SectionCard
            title="Account Security"
            subtitle="Information about your shop account."
            icon={<ShieldCheck size={25} />}
          >
            <div className="rounded-xl bg-[#f8effb] p-4">
              <div className="flex items-start gap-3">
                <ShieldCheck className="mt-0.5 shrink-0 text-[#9422aa]" size={23} />
                <div>
                  <p className="text-sm font-bold text-[#392044]">
                    Your account is protected
                  </p>
                  <p className="mt-1 text-xs leading-5 text-[#927d99]">
                    Your shop dashboard uses authenticated access.
                    Keep your login credentials private.
                  </p>
                </div>
              </div>
            </div>

            <div className="mt-5 space-y-4">
              <div>
                <p className="text-xs font-bold text-[#a18ba9]">
                  ACCOUNT EMAIL
                </p>
                <p className="mt-1 text-sm font-semibold text-[#493052]">
                  {query.data?.email ?? "Not available"}
                </p>
              </div>

              <div>
                <p className="text-xs font-bold text-[#a18ba9]">
                  ACCOUNT MOBILE
                </p>
                <p className="mt-1 text-sm font-semibold text-[#493052]">
                  {query.data?.mobile ?? "Not available"}
                </p>
              </div>
            </div>
          </SectionCard>

          <SectionCard
            title="Security Guidance"
            subtitle="Ways to protect your shop account."
            icon={<ShieldCheck size={25} />}
          >
            <div className="space-y-4 text-sm text-[#795d83]">
              {[
                "Use a strong, unique password.",
                "Do not share your owner login with staff.",
                "Log out when using a shared device.",
              ].map((item) => (
                <div key={item} className="flex items-center gap-3">
                  <ShieldCheck size={19} className="shrink-0 text-[#9422aa]" />
                  <span>{item}</span>
                </div>
              ))}
            </div>

            <p className="mt-5 rounded-xl bg-[#fcf8fd] p-3 text-xs leading-5 text-[#a18ba9]">
              Password changes and session management are not currently
              connected to this settings screen.
            </p>
          </SectionCard>
        </div>
      )}

      {/* LOYALTY & QR */}
      {activeTab === "loyalty" && (
        <div className="grid items-start gap-5 xl:grid-cols-2">
          <SectionCard
            title="Loyalty Preferences"
            subtitle="Manage how customer rewards work in your shop."
            icon={<Gift size={25} />}
          >
            <Toggle
              title="Automatic reset after redemption"
              description="Reset customer progress after a reward is redeemed."
              checked={settings.loyalty.autoResetAfterRedemption}
              onChange={(value) =>
                updateLoyalty("autoResetAfterRedemption", value)
              }
            />

            <div className="pt-4">
              <Field label="Minimum purchase amount (₹)">
                <Input
                  type="number"
                  min="0"
                  value={settings.loyalty.minimumPurchaseAmount}
                  onChange={(event) =>
                    updateLoyalty(
                      "minimumPurchaseAmount",
                      Number(event.target.value)
                    )
                  }
                />
              </Field>
            </div>
          </SectionCard>

          <SectionCard
            title="QR Code Preferences"
            subtitle="Configure customer QR token validity."
            icon={<QrCode size={25} />}
          >
            <Field label="QR token validity">
              <Select
                value={String(settings.qr.tokenValidityMinutes)}
                onChange={(event) =>
                  updateQR(Number(event.target.value))
                }
              >
                <option value="1">1 minute</option>
                <option value="2">2 minutes</option>
                <option value="5">5 minutes</option>
                <option value="10">10 minutes</option>
                <option value="15">15 minutes</option>
                <option value="30">30 minutes</option>
                <option value="60">60 minutes</option>
              </Select>
            </Field>

            <div className="mt-5 flex items-start gap-3 rounded-xl bg-[#f8effb] p-4">
              <Clock3 size={21} className="mt-0.5 shrink-0 text-[#9422aa]" />
              <p className="text-xs leading-5 text-[#927d99]">
                QR tokens will remain valid for the selected duration.
                Shorter validity can help limit the time a token can be reused.
              </p>
            </div>
          </SectionCard>
        </div>
      )}

      {/* DATA & REPORTS */}
      {activeTab === "reports" && (
        <div className="grid items-start gap-5 md:grid-cols-2">
          <SectionCard
            title="Customer Reports"
            subtitle="View customer activity and export information."
            icon={<Users size={25} />}
          >
            <Link
              to="/shop/reports"
              className="flex items-center justify-between rounded-xl border border-[#eee0f1] bg-[#fcf8fd] p-4 text-sm font-semibold text-[#75428b] transition hover:border-[#dcb9e5] hover:bg-[#f8edfb]"
            >
              <span className="flex items-center gap-3">
                <Users size={19} />
                Open customer reports
              </span>
              <Download size={17} />
            </Link>
          </SectionCard>

          <SectionCard
            title="Redemption Reports"
            subtitle="Review reward redemption activity."
            icon={<Gift size={25} />}
          >
            <Link
              to="/shop/reports"
              className="flex items-center justify-between rounded-xl border border-[#eee0f1] bg-[#fcf8fd] p-4 text-sm font-semibold text-[#75428b] transition hover:border-[#dcb9e5] hover:bg-[#f8edfb]"
            >
              <span className="flex items-center gap-3">
                <Gift size={19} />
                Open redemption reports
              </span>
              <Download size={17} />
            </Link>
          </SectionCard>
        </div>
      )}

      {/* SAVE SETTINGS */}
      {activeTab !== "staff" &&
        activeTab !== "security" &&
        activeTab !== "reports" && (
          <div className="flex flex-col justify-between gap-4 rounded-2xl border border-[#f0e1f3] bg-white p-5 shadow-[0_5px_20px_rgba(120,70,140,0.05)] sm:flex-row sm:items-center">
            <div>
              <p className="text-sm font-extrabold text-[#392044]">
                Save your changes
              </p>
              <p className="mt-1 text-xs text-[#927d99]">
                Your updated preferences will be saved to your shop.
              </p>
            </div>

            <Button
              onClick={saveSettings}
              className="!bg-gradient-to-r !from-purple-600 !to-fuchsia-600 !text-white shadow-md shadow-purple-200"
            >
              <Save size={16} />
              Save Settings
            </Button>
          </div>
        )}
    </div>
  );
}
