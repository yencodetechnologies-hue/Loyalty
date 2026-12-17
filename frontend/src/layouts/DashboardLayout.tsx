
import { NavLink, Outlet, useNavigate } from "react-router-dom";
import { useState, type ReactNode } from "react";
import {
  BarChart3,
  Gift,
  LayoutDashboard,
  LogOut,
  Menu,
  QrCode,
  Settings,
  Store,
  Ticket,
  UserRound,
  Users,
  CreditCard,
  Receipt,
  X,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { APP_NAME } from "../utils/cn";
import { Button } from "../components/ui";

const icons: Record<string, ReactNode> = {
  Dashboard: <LayoutDashboard size={16} />,
  Shops: <Store size={16} />,
  Customers: <Users size={16} />,
  Transactions: <Receipt size={16} />,
  Rewards: <Gift size={16} />,
  Reports: <BarChart3 size={16} />,
  Settings: <Settings size={16} />,
  Profile: <UserRound size={16} />,
  Offers: <Ticket size={16} />,
  "Scan QR": <QrCode size={16} />,
  "Loyalty cards": <CreditCard size={16} />,
  Redemptions: <Gift size={16} />,
};

type DashboardLayoutProps = {
  items: { to: string; label: string }[];
  home: string;
  theme?: "admin" | "shop";
};

export function DashboardLayout({
  items,
  home,
  theme = "admin",
}: DashboardLayoutProps) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);

  const initial = (user?.name ?? "U").slice(0, 1).toUpperCase();
  const isShopTheme = theme === "shop";

  const colors = isShopTheme
    ? {
        overlay: "bg-purple-950/35",
        sidebar:
          "bg-[linear-gradient(180deg,#9d5bb5_0%,#80469d_45%,#613477_100%)] text-white shadow-[12px_0_32px_rgba(97,52,119,0.22)]",
        logo: "bg-gradient-to-b from-white/40 to-purple-300/30 text-white",
        subtitle: "text-purple-100/80",
        close: "text-white",
        active:
          "bg-gradient-to-b from-white to-[#fdf5ff] text-[#743b8b] shadow-[0_5px_0_rgba(70,35,85,0.12),0_8px_18px_rgba(70,35,85,0.12)]",
        inactive: "text-purple-50/90 hover:bg-white/15 hover:text-white",
        profile:
          "bg-white/15 shadow-[inset_0_1px_0_rgba(255,255,255,0.2)]",
        avatar: "bg-gradient-to-b from-pink-200 to-purple-200 text-[#713b88]",
        header:
          "border-purple-100 bg-white/85 shadow-[0_8px_24px_rgba(120,75,145,0.08)]",
        menu: "hover:bg-purple-50 text-[#75428b]",
        topAvatar: "bg-gradient-to-b from-pink-100 to-purple-100 text-[#75428b]",
        main: "bg-[#fcf8ff]",
      }
    : {
        overlay: "bg-teal-950/40",
        sidebar:
          "bg-[linear-gradient(180deg,#0e4f4a_0%,#0b3f3c_42%,#072e2c_100%)] text-teal-50 shadow-[12px_0_32px_rgba(7,46,44,0.28)]",
        logo: "bg-gradient-to-b from-teal-300/40 to-teal-900/40 text-teal-50",
        subtitle: "text-teal-100/70",
        close: "text-teal-50",
        active:
          "bg-gradient-to-b from-white to-teal-50 text-teal-900 shadow-[0_6px_0_rgba(0,0,0,0.12),0_10px_18px_rgba(0,0,0,0.16)]",
        inactive: "text-teal-50/80 hover:bg-white/10 hover:text-white",
        profile:
          "bg-white/10 shadow-[inset_0_1px_0_rgba(255,255,255,0.16),0_8px_16px_rgba(0,0,0,0.16)]",
        avatar: "bg-gradient-to-b from-teal-200/40 to-teal-800/40 text-white",
        header:
          "border-teal-900/8 bg-white/75 shadow-[0_10px_24px_rgba(11,63,60,0.08)]",
        menu: "hover:bg-teal-50 text-teal-800",
        topAvatar: "bg-gradient-to-b from-teal-50 to-teal-100 text-teal-800",
        main: "",
      };

  return (
    <div className={`min-h-screen lg:grid lg:grid-cols-[260px_1fr] ${colors.main}`}>
      {open ? (
        <button
          className={`fixed inset-0 z-30 lg:hidden ${colors.overlay}`}
          aria-label="Close navigation"
          onClick={() => setOpen(false)}
        />
      ) : null}

      <aside
        className={`${open ? "translate-x-0" : "-translate-x-full"} fixed inset-y-0 left-0 z-40 flex w-[260px] flex-col transition duration-300 lg:sticky lg:top-0 lg:h-screen lg:translate-x-0 ${colors.sidebar}`}
      >
        <div className="flex items-start justify-between px-5 py-6">
          <div className="flex items-center gap-3">
            <span
              className={`icon-3d flex h-10 w-10 items-center justify-center rounded-2xl text-sm font-extrabold ${colors.logo}`}
            >
              LR
            </span>

            <div>
              <p className="text-base font-bold tracking-tight">
                {APP_NAME}
              </p>
              <p className={`text-xs ${colors.subtitle}`}>
                {user?.role === "super_admin"
                  ? "Super Admin"
                  : "Shop workspace"}
              </p>
            </div>
          </div>

          <button
            className={`rounded-lg p-1 lg:hidden ${colors.close}`}
            onClick={() => setOpen(false)}
            aria-label="Close navigation"
          >
            <X size={18} />
          </button>
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto px-3 pb-4">
          {items.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === home}
              onClick={() => setOpen(false)}
              className={({ isActive }) =>
                `flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-medium transition ${
                  isActive ? colors.active : colors.inactive
                }`
              }
            >
              {icons[item.label] ?? <LayoutDashboard size={16} />}
              {item.label}
            </NavLink>
          ))}
        </nav>

        <div className="border-t border-white/15 px-4 py-4">
          <div
            className={`flex items-center gap-3 rounded-2xl px-3 py-2.5 ${colors.profile}`}
          >
            <span
              className={`icon-3d flex h-9 w-9 items-center justify-center rounded-full text-sm font-bold ${colors.avatar}`}
            >
              {initial}
            </span>

            <div className="min-w-0">
              <p className="truncate text-sm font-semibold">
                {user?.name}
              </p>
              <p className={`truncate text-xs ${colors.subtitle}`}>
                {user?.email || user?.mobile || user?.role}
              </p>
            </div>
          </div>
        </div>
      </aside>

      <div className="min-w-0">
        <header
          className={`sticky top-0 z-20 flex items-center justify-between border-b px-4 py-3 backdrop-blur ${colors.header}`}
        >
          <button
            className={`rounded-xl p-2 lg:hidden ${colors.menu}`}
            onClick={() => setOpen((value) => !value)}
            aria-label="Toggle navigation"
          >
            <Menu size={18} />
          </button>

          <div className="hidden items-center gap-3 lg:flex">
            <span
              className={`icon-3d flex h-9 w-9 items-center justify-center rounded-full text-sm font-bold ${colors.topAvatar}`}
            >
              {initial}
            </span>

            <div>
              <p className="text-sm font-semibold text-slate-800">
                {user?.name}
              </p>
              <p className="text-xs text-slate-500">
                {user?.role === "super_admin"
                  ? "Platform administrator"
                  : "Shop team"}
              </p>
            </div>
          </div>

          <Button
            variant="ghost"
            onClick={async () => {
              await logout();
              navigate(
                user?.role === "super_admin"
                  ? "/admin/login"
                  : "/shop/login"
              );
            }}
          >
            <LogOut size={16} />
            Logout
          </Button>
        </header>

        <main className={`stage-3d p-4 md:p-8 ${colors.main}`}>
          <Outlet />
        </main>
      </div>
    </div>
  );
}
