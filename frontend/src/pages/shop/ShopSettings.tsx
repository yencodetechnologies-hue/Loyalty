
import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  BarChart3,
  Bell,
  Clock3,
  Download,
  Pencil,
  Gift,
  Printer,
  QrCode,
  RefreshCw,
  Search,
  Save,
  Settings as SettingsIcon,
  ShieldCheck,
  SlidersHorizontal,
  Store,
  Ticket,
  Trash2,
  Users,
  X,
} from "lucide-react";
import { toast } from "sonner";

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
import settingsHero from "../../assets/adminsettings.png";
import { ShopPageHero } from "../../components/ShopPageHero";
import { QRCodeImage } from "../../components/QRCodeImage";
import "./ShopSettings.css";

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

type StaffPermission =
  | "scan"
  | "add_stamps"
  | "redeem"
  | "view_customers"
  | "view_transactions"
  | "manage_offers"
  | "view_reports";

type StaffRole = "manager" | "cashier" | "custom";

const staffRolePresets: Record<StaffRole, StaffPermission[]> = {
  manager: ["scan", "add_stamps", "redeem", "view_customers", "view_transactions", "manage_offers", "view_reports"],
  cashier: ["scan", "add_stamps", "redeem"],
  custom: [],
};

const staffRoleOptions: { value: StaffRole; label: string }[] = [
  { value: "manager", label: "Manager — full shop access" },
  { value: "cashier", label: "Cashier — scan, stamp and redeem" },
  { value: "custom", label: "Custom — choose permissions" },
];

const staffPermissionOptions: { value: StaffPermission; label: string }[] = [
  { value: "scan", label: "Scan customer QR codes" },
  { value: "add_stamps", label: "Add stamps and purchase progress" },
  { value: "redeem", label: "Redeem rewards" },
  { value: "view_customers", label: "View customer details and cards" },
  { value: "view_transactions", label: "View transactions and redemptions" },
  { value: "manage_offers", label: "Manage offers" },
  { value: "view_reports", label: "View reports" },
];

type StaffForm = {
  staffRole: StaffRole;
  name: string;
  mobile: string;
  email: string;
  password: string;
  permissions: StaffPermission[];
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
  staffRole: StaffRole;
  status: "active" | "inactive";
  permissions: StaffPermission[];
  userId?: {
    _id?: string;
    name?: string;
    email?: string;
    mobile?: string;
    status?: "active" | "inactive";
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
  disabled = false,
}: {
  title: string;
  description: string;
  checked: boolean;
  onChange: (value: boolean) => void;
  disabled?: boolean;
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
        disabled={disabled}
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

  const [member, setMember] = useState<StaffForm>({
    staffRole: "cashier",
    name: "",
    mobile: "",
    email: "",
    password: "",
    permissions: ["scan", "add_stamps", "redeem"],
  });
  const [editingStaffId, setEditingStaffId] = useState<string | null>(null);
  const [staffSearch, setStaffSearch] = useState("");
  const [staffStatus, setStaffStatus] = useState<"all" | "active" | "inactive">("all");
  const [staffActionId, setStaffActionId] = useState<string | null>(null);
  const [savingSettings, setSavingSettings] = useState(false);
  const [regeneratingQr, setRegeneratingQr] = useState(false);
  const [shopQrDataUrl, setShopQrDataUrl] = useState("");
  const settingsSaveLock = useRef(false);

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

  function updateLoyalty(
    key: "minimumPurchaseAmount",
    value: number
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

  async function persistSettings(next: ShopSettingsState, revertOnError: boolean) {
    if (settingsSaveLock.current) return;
    const previous = settings;
    settingsSaveLock.current = true;
    setSavingSettings(true);
    setSettings(next);
    try {
      const response = await api.put("/shop/settings", { settings: next });
      const data = response.data.data;
      client.setQueryData(["shop-settings"], data);
      setSettings({
        notifications: { ...defaultSettings.notifications, ...data.settings?.notifications },
        loyalty: { ...defaultSettings.loyalty, ...data.settings?.loyalty },
        qr: { ...defaultSettings.qr, ...data.settings?.qr },
      });
      toast.success("Settings saved successfully");
    } catch (error) {
      if (revertOnError) setSettings(previous);
      toast.error(apiError(error));
    } finally {
      settingsSaveLock.current = false;
      setSavingSettings(false);
    }
  }

  async function saveSettings() {
    await persistSettings(settings, false);
  }

  function saveToggle(
    section: "notifications" | "loyalty",
    key: keyof ShopSettingsState["notifications"] | keyof ShopSettingsState["loyalty"],
    value: boolean
  ) {
    if (section === "notifications") {
      const next = {
        ...settings,
        notifications: {
          ...settings.notifications,
          [key]: value,
        },
      };
      void persistSettings(next, true);
      return;
    }
    const next = {
      ...settings,
      loyalty: {
        ...settings.loyalty,
        [key]: value,
      },
    };
    void persistSettings(next, true);
  }

  function resetStaffForm() {
    setEditingStaffId(null);
    setMember({
      staffRole: "cashier",
      name: "",
      mobile: "",
      email: "",
      password: "",
      permissions: ["scan", "add_stamps", "redeem"],
    });
  }

  function editStaff(item: StaffMember) {
    setEditingStaffId(item._id);
    setMember({
      staffRole: item.staffRole ?? "cashier",
      name: item.userId?.name ?? "",
      mobile: item.userId?.mobile ?? "",
      email: item.userId?.email ?? "",
      password: "",
      permissions: item.permissions ?? [],
    });
  }

  async function saveStaff(event: FormEvent) {
    event.preventDefault();
    if (staffActionId === "form") return;
    setStaffActionId("form");
    try {
      if (editingStaffId) {
        await api.put(`/shop/staff/${editingStaffId}`, {
          ...member,
          password: member.password || undefined,
        });
        toast.success("Staff member updated");
      } else {
        await api.post("/shop/staff", member);
        toast.success("Staff member added");
      }

      resetStaffForm();
      await client.invalidateQueries({
        queryKey: ["shop-staff"],
      });
    } catch (error) {
      toast.error(apiError(error));
    } finally {
      setStaffActionId(null);
    }
  }

  async function changeStaffStatus(item: StaffMember) {
    const status = item.status === "active" ? "inactive" : "active";
    setStaffActionId(item._id);
    try {
      await api.put(`/shop/staff/${item._id}`, { status });
      toast.success(`Staff member ${status === "active" ? "activated" : "deactivated"}`);
      await client.invalidateQueries({ queryKey: ["shop-staff"] });
    } catch (error) {
      toast.error(apiError(error));
    } finally {
      setStaffActionId(null);
    }
  }

  async function removeStaff(item: StaffMember) {
    const name = item.userId?.name ?? "this staff member";
    if (!window.confirm(`Remove ${name} from this shop? Their historical transactions will be retained.`)) return;
    setStaffActionId(item._id);
    try {
      await api.delete(`/shop/staff/${item._id}`);
      toast.success("Staff member removed");
      if (editingStaffId === item._id) resetStaffForm();
      await client.invalidateQueries({ queryKey: ["shop-staff"] });
    } catch (error) {
      toast.error(apiError(error));
    } finally {
      setStaffActionId(null);
    }
  }

  async function regenerateShopCode() {
    if (!window.confirm("Generate a new shop code? Existing printed shop QR links remain valid, but the old manual shop code will stop working.")) return;
    setRegeneratingQr(true);
    try {
      const response = await api.post("/shop/settings/qr/regenerate");
      client.setQueryData(["shop-settings"], (previous: Record<string, unknown> | undefined) => ({
        ...previous,
        ...response.data.data,
      }));
      await client.invalidateQueries({ queryKey: ["shop-profile"] });
      toast.success("Shop code regenerated");
    } catch (error) {
      toast.error(apiError(error));
    } finally {
      setRegeneratingQr(false);
    }
  }

  function downloadShopQr() {
    if (!shopQrDataUrl || !query.data?.shopCode) return;
    const link = document.createElement("a");
    link.href = shopQrDataUrl;
    link.download = `shop-${String(query.data.shopCode).toLowerCase()}-qr.png`;
    link.click();
  }

  const visibleStaff = ((staff.data ?? []) as StaffMember[]).filter((item) => {
    const status = item.status === "active" && item.userId?.status !== "inactive" ? "active" : "inactive";
    const search = staffSearch.trim().toLowerCase();
    const matchesStatus = staffStatus === "all" || status === staffStatus;
    const matchesSearch = !search || [item.userId?.name, item.userId?.email, item.userId?.mobile]
      .some((value) => String(value ?? "").toLowerCase().includes(search));
    return matchesStatus && matchesSearch;
  });

  return (
    <div className="mx-auto w-full max-w-[1400px] space-y-5 text-[#392044]">
      <div className="shop-settings-header-group">
        <ShopPageHero
          title="Settings"
          description="Manage your shop operations, team, notifications and loyalty preferences."
          image={settingsHero}
          imageAlt="Settings controls and gear"
        />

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
                disabled={savingSettings}
                onChange={(value) => saveToggle("loyalty", "requirePurchaseConfirmation", value)}
              />

              <Toggle
                title="Allow reward redemption"
                description="Enable staff to redeem customer rewards."
                checked={settings.loyalty.allowRewardRedemption}
                disabled={savingSettings}
                onChange={(value) => saveToggle("loyalty", "allowRewardRedemption", value)}
              />

              <Toggle
                title="Show reward details to staff"
                description="View reward description and progress while scanning."
                checked={settings.loyalty.showRewardDetailsToStaff}
                disabled={savingSettings}
                onChange={(value) => saveToggle("loyalty", "showRewardDetailsToStaff", value)}
              />

              <Toggle
                title="Auto reset after redemption"
                description="Reset progress and start a new cycle after redemption. When off, the card is completed and progress is retained."
                checked={settings.loyalty.autoResetAfterRedemption}
                disabled={savingSettings}
                onChange={(value) => saveToggle("loyalty", "autoResetAfterRedemption", value)}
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
                    disabled={savingSettings}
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
                    className="shop-settings-number-input"
                    value={settings.loyalty.minimumPurchaseAmount}
                    disabled={savingSettings}
                    onWheel={(event) => event.currentTarget.blur()}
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
                <div className="grid gap-2 sm:grid-cols-[1fr_150px]">
                  <label className="relative">
                    <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#9a7ba4]" />
                    <Input
                      value={staffSearch}
                      onChange={(event) => setStaffSearch(event.target.value)}
                      placeholder="Search staff..."
                      className="pl-9"
                      aria-label="Search staff"
                    />
                  </label>
                  <Select
                    value={staffStatus}
                    onChange={(event) => setStaffStatus(event.target.value as typeof staffStatus)}
                    aria-label="Filter staff by status"
                  >
                    <option value="all">All statuses</option>
                    <option value="active">Active</option>
                    <option value="inactive">Inactive</option>
                  </Select>
                </div>
                {visibleStaff.length ? visibleStaff.map((item) => (
                  <div
                    key={item._id}
                    className="rounded-xl bg-[#fcf7fd] p-3"
                  >
                    <div className="flex items-start gap-3">
                      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#f1dafa] to-[#fce4ed] font-bold text-[#8c20a7]">
                        {String(item.userId?.name ?? "S").slice(0, 1).toUpperCase()}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="truncate text-sm font-bold text-[#392044]">{item.userId?.name ?? "Staff member"}</p>
                          <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${(item.status === "active" && item.userId?.status !== "inactive") ? "bg-emerald-100 text-emerald-700" : "bg-slate-100 text-slate-600"}`}>
                            {(item.status === "active" && item.userId?.status !== "inactive") ? "Active" : "Inactive"}
                          </span>
                        </div>
                        <p className="text-[10px] font-semibold capitalize text-[#78458a]">{item.staffRole ?? "cashier"}</p>
                        <p className="truncate text-xs text-[#927d99]">{item.userId?.email ?? ""} · {item.userId?.mobile ?? ""}</p>
                        <p className="mt-1 text-[10px] leading-4 text-[#927d99]">
                          {(item.permissions ?? []).map((permission) => staffPermissionOptions.find((option) => option.value === permission)?.label ?? permission).join(" · ") || "No permissions"}
                        </p>
                      </div>
                    </div>
                    <div className="mt-3 flex flex-wrap justify-end gap-2">
                      <Button type="button" variant="secondary" disabled={staffActionId === item._id} onClick={() => editStaff(item)}>
                        <Pencil size={13} /> Edit
                      </Button>
                      <Button type="button" variant="secondary" disabled={staffActionId === item._id} onClick={() => void changeStaffStatus(item)}>
                        {item.status === "active" ? "Deactivate" : "Activate"}
                      </Button>
                      <Button type="button" variant="danger" disabled={staffActionId === item._id} onClick={() => void removeStaff(item)}>
                        <Trash2 size={13} /> Remove
                      </Button>
                    </div>
                  </div>
                )) : (
                  <EmptyState title="No matching staff" body="Try a different search or status filter." />
                )}
              </div>
            ) : (
              <EmptyState
                title="No staff members yet"
                body="Add a staff member to give them access to your shop workspace."
              />
            )}
          </SectionCard>

          <SectionCard
            title={editingStaffId ? "Edit Staff Member" : "Add Staff Member"}
            subtitle={editingStaffId ? "Update staff details and access permissions." : "Create a staff account for your shop."}
            icon={<Users size={25} />}
          >
            <form className="space-y-4" onSubmit={saveStaff}>
              <Field label="Staff role">
                <Select
                  value={member.staffRole}
                  onChange={(event) => {
                    const staffRole = event.target.value as StaffRole;
                    setMember({
                      ...member,
                      staffRole,
                      permissions: staffRole === "custom"
                        ? member.permissions
                        : staffRolePresets[staffRole],
                    });
                  }}
                >
                  {staffRoleOptions.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
                </Select>
              </Field>
              <Field label="Full name">
                <Input
                  value={member.name}
                  onChange={(event) =>
                    setMember({ ...member, name: event.target.value })
                  }
                  placeholder="Enter staff name"
                  required
                  minLength={2}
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
                  minLength={8}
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

              <Field label={editingStaffId ? "New password (optional)" : "Password"}>
                <Input
                  type="password"
                  value={member.password}
                  onChange={(event) =>
                    setMember({ ...member, password: event.target.value })
                  }
                  placeholder={editingStaffId ? "Leave blank to keep current password" : "Create a password"}
                  required={!editingStaffId}
                  minLength={8}
                />
              </Field>

              <fieldset className="space-y-2 rounded-xl border border-[#f0e1f3] p-3">
                <legend className="px-1 text-sm font-bold text-[#392044]">Permissions</legend>
                {staffPermissionOptions.map((option) => (
                  <label key={option.value} className="flex items-center gap-2 text-xs text-[#684575]">
                    <input
                      type="checkbox"
                      checked={member.permissions.includes(option.value)}
                      onChange={(event) => setMember({
                        ...member,
                        staffRole: "custom",
                        permissions: event.target.checked
                          ? [...new Set([...member.permissions, option.value])]
                          : member.permissions.filter((permission) => permission !== option.value),
                      })}
                      className="accent-[#9200b8]"
                    />
                    {option.label}
                  </label>
                ))}
              </fieldset>

              <div className="flex gap-2">
                {editingStaffId && <Button type="button" variant="secondary" className="flex-1" onClick={resetStaffForm}><X size={15} /> Cancel</Button>}
                <Button disabled={staffActionId === "form"} className="flex-1 !bg-gradient-to-r !from-purple-600 !to-fuchsia-600 !text-white">
                  {staffActionId === "form" ? "Saving..." : editingStaffId ? "Save Staff Changes" : "Add staff member"}
              </Button>
              </div>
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
              disabled={savingSettings}
              onChange={(value) => saveToggle("notifications", "newCustomer", value)}
            />

            <Toggle
              title="Reward redeemed"
              description="Get notified when a customer redeems a reward."
              checked={settings.notifications.rewardRedeemed}
              disabled={savingSettings}
              onChange={(value) => saveToggle("notifications", "rewardRedeemed", value)}
            />

            <Toggle
              title="Offer expiry"
              description="Receive reminders about offers approaching their expiry."
              checked={settings.notifications.offerExpiry}
              disabled={savingSettings}
              onChange={(value) => saveToggle("notifications", "offerExpiry", value)}
            />

            <Toggle
              title="Daily summary"
              description="Receive a summary of your shop's daily loyalty activity."
              checked={settings.notifications.dailySummary}
              disabled={savingSettings}
              onChange={(value) => saveToggle("notifications", "dailySummary", value)}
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
              description="Reset progress and start a new cycle after redemption. When off, the card is completed and progress is retained."
              checked={settings.loyalty.autoResetAfterRedemption}
              disabled={savingSettings}
              onChange={(value) => saveToggle("loyalty", "autoResetAfterRedemption", value)}
            />

            <div className="pt-4">
              <Field label="Minimum purchase amount (₹)">
                <Input
                  type="number"
                  min="0"
                  className="shop-settings-number-input"
                  value={settings.loyalty.minimumPurchaseAmount}
                  disabled={savingSettings}
                  onWheel={(event) => event.currentTarget.blur()}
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
                disabled={savingSettings}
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

          <SectionCard
            title="Shop QR Code"
            subtitle="Display, download, print or securely rotate your shop code."
            icon={<QrCode size={25} />}
            className="xl:col-span-2"
          >
            <div className="grid items-center gap-5 sm:grid-cols-[180px_1fr]">
              <div className="shop-settings-qr-print flex flex-col items-center gap-3 rounded-2xl border border-[#f0e1f3] bg-[#fcf7fd] p-4">
                <p className="text-sm font-extrabold text-[#392044]">{query.data?.name ?? "Your shop"}</p>
                {query.data?.shopId ? (
                  <QRCodeImage
                    value={`${window.location.origin}/customer/explore?shopId=${encodeURIComponent(String(query.data.shopId))}`}
                    size={148}
                    alt={`QR code to explore offers at ${query.data.name ?? "your shop"}`}
                    className="h-[148px] w-[148px]"
                    onGenerated={setShopQrDataUrl}
                  />
                ) : <Skeleton className="h-[148px] w-[148px]" />}
                <p className="text-[10px] font-bold uppercase tracking-wide text-[#927d99]">Shop code</p>
                <p className="font-mono text-lg font-black tracking-[0.14em] text-[#7c2798]">{query.data?.shopCode ?? "Loading…"}</p>
              </div>
              <div className="space-y-3">
                <p className="text-sm leading-6 text-[#927d99]">
                  Customers can scan this code to open your shop and browse live offers. The QR link uses your shop identity, so rotating the manual shop code does not invalidate printed QR links or loyalty cards.
                </p>
                <div className="flex flex-wrap gap-2 shop-settings-qr-actions">
                  <Button type="button" variant="secondary" disabled={!shopQrDataUrl} onClick={downloadShopQr}>
                    <Download size={15} /> Download QR
                  </Button>
                  <Button type="button" variant="secondary" disabled={!shopQrDataUrl} onClick={() => window.print()}>
                    <Printer size={15} /> Print QR
                  </Button>
                  <Button type="button" variant="secondary" disabled={regeneratingQr} onClick={() => void regenerateShopCode()}>
                    <RefreshCw size={15} className={regeneratingQr ? "animate-spin" : ""} />
                    {regeneratingQr ? "Generating…" : "Regenerate shop code"}
                  </Button>
                </div>
              </div>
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
              disabled={savingSettings}
              onClick={saveSettings}
              className="!bg-gradient-to-r !from-purple-600 !to-fuchsia-600 !text-white shadow-md shadow-purple-200"
            >
              <Save size={16} />
              {savingSettings ? "Saving..." : "Save Settings"}
            </Button>
          </div>
        )}
    </div>
  );
}
