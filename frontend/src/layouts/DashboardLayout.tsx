
import { Link, NavLink, Outlet, useNavigate } from "react-router-dom";
import { useState, type ReactNode } from "react";
import {
  BarChart3,
  Bell,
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
  Check,
  CheckCheck,
  Loader2,
} from "lucide-react";

import { useAuth } from "../context/AuthContext";
import { APP_NAME } from "../utils/cn";
import { api, apiError } from "../services/api";
import {
  AppHeader,
  HeaderDropdownPanel,
  HeaderProfileButton,
  headerIconActionClass,
} from "../components/AppHeader";
import { cn } from "../utils/cn";

const icons: Record<string, ReactNode> = {
  Dashboard: <LayoutDashboard size={15} />,
  Shops: <Store size={15} />,
  Customers: <Users size={15} />,
  Transactions: <Receipt size={15} />,
  Rewards: <Gift size={15} />,
  Reports: <BarChart3 size={15} />,
  Settings: <Settings size={15} />,
  Profile: <UserRound size={15} />,
  Offers: <Ticket size={15} />,
  "Scan QR": <QrCode size={15} />,
  "Loyalty cards": <CreditCard size={15} />,
  Subscription: <CreditCard size={15} />,
  Redemptions: <Gift size={15} />,
};

type DashboardLayoutProps = {
  items: { to: string; label: string }[];
  home: string;
  theme?: "admin" | "shop";
};

type NotificationItem = {
  _id: string;
  type: string;
  title: string;
  body: string;
  read: boolean;
  createdAt: string;
};

export function DashboardLayout({
  items,
  home,
  theme = "admin",
}: DashboardLayoutProps) {
  const { user, logout } = useAuth();
  const visibleItems = items.filter((item) => item.to !== "/shop/subscription" || user?.role === "shop_owner");
  const navigate = useNavigate();

  const [open, setOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);

  // ADMIN NOTIFICATIONS
  const [notificationOpen, setNotificationOpen] = useState(false);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [notificationLoading, setNotificationLoading] = useState(false);
  const [notificationError, setNotificationError] = useState("");
  const [markingAllRead, setMarkingAllRead] = useState(false);

  const initial = (user?.name ?? "U").slice(0, 1).toUpperCase();
  const isShopTheme = theme === "shop";
  const isAdmin = user?.role === "super_admin" && !isShopTheme;
  const canAccessNotifications = isAdmin || isShopTheme;
  const notificationEndpoint = isAdmin
    ? "/admin/notifications"
    : "/shop/notifications";

  const loadNotifications = async () => {
    if (!canAccessNotifications) return;

    setNotificationLoading(true);
    setNotificationError("");

    try {
      const response = await api.get(notificationEndpoint);
      const data = response.data?.data;

      const items: NotificationItem[] = Array.isArray(data)
        ? data
        : Array.isArray(data?.items)
          ? data.items
          : Array.isArray(data?.data)
            ? data.data
            : [];

      setNotifications(items);

      const count =
        typeof data?.unreadCount === "number"
          ? data.unreadCount
          : items.filter((item) => !item.read).length;

      setUnreadCount(count);
    } catch (error) {
      setNotificationError(apiError(error));
    } finally {
      setNotificationLoading(false);
    }
  };

  const toggleNotifications = async () => {
    const nextState = !notificationOpen;
    setNotificationOpen(nextState);
    setProfileOpen(false);

    if (nextState) {
      await loadNotifications();
    }
  };

  const markNotificationRead = async (id: string) => {
    const selected = notifications.find((item) => item._id === id);

    if (!selected || selected.read) return;

    try {
      await api.post(`${notificationEndpoint}/${id}/read`);

      setNotifications((current) =>
        current.map((item) =>
          item._id === id ? { ...item, read: true } : item
        )
      );

      setUnreadCount((count) => Math.max(0, count - 1));
    } catch (error) {
      setNotificationError(apiError(error));
    }
  };

  const markAllNotificationsRead = async () => {
    if (unreadCount === 0 || markingAllRead) return;

    setMarkingAllRead(true);
    setNotificationError("");

    try {
      await api.post(`${notificationEndpoint}/read-all`);

      setNotifications((current) =>
        current.map((item) => ({ ...item, read: true }))
      );

      setUnreadCount(0);
    } catch (error) {
      setNotificationError(apiError(error));
    } finally {
      setMarkingAllRead(false);
    }
  };

  const formatNotificationDate = (date: string) => {
    const parsedDate = new Date(date);

    if (Number.isNaN(parsedDate.getTime())) return "";

    return parsedDate.toLocaleString("en-IN", {
      day: "numeric",
      month: "short",
      hour: "numeric",
      minute: "2-digit",
    });
  };

  const handleLogout = async () => {
    setProfileOpen(false);
    await logout();

    navigate(
      user?.role === "super_admin"
        ? "/admin/login"
        : "/shop/login"
    );
  };

  const colors = isShopTheme
    ? {
        overlay: "bg-purple-950/35",
        sidebar:
          "bg-[linear-gradient(180deg,#81118f_0%,#86149b_48%,#711080_100%)] text-white shadow-[6px_0_20px_rgba(91,15,111,0.16)]",
        logo:
          "bg-gradient-to-b from-white/40 to-purple-300/30 text-white",
        subtitle: "text-purple-100/80",
        close: "text-white",
        active:
          "bg-white text-[#35104d] shadow-sm",
        inactive:
          "text-white/90 hover:bg-white/15 hover:text-white",
        profile:
          "bg-white/15 shadow-[inset_0_1px_0_rgba(255,255,255,0.2)]",
        avatar:
          "bg-gradient-to-b from-pink-200 to-purple-200 text-[#713b88]",
        header:
          "border-purple-100 bg-white/95 shadow-[0_2px_10px_rgba(120,75,145,0.06)]",
        menu: "hover:bg-purple-50 text-[#75428b]",
        topAvatar:
          "bg-gradient-to-b from-pink-100 to-purple-100 text-[#75428b]",
        main: "bg-[#fff8fd]",
        dropdown:
          "border-purple-100 bg-white shadow-[0_12px_35px_rgba(100,60,120,0.16)]",
        dropdownHover: "hover:bg-purple-50 text-[#75428b]",
      }
    : {
        overlay: "bg-purple-950/45",
        sidebar:
          "bg-[linear-gradient(180deg,#81118f_0%,#86149b_48%,#711080_100%)] text-white shadow-[6px_0_20px_rgba(91,15,111,0.16)]",
        logo:
          "bg-gradient-to-br from-pink-300/50 to-purple-300/30 text-white",
        subtitle: "text-purple-100/80",
        close: "text-white",
        active:
          "bg-white text-[#35104d] shadow-sm",
        inactive:
          "text-white/90 hover:bg-white/15 hover:text-white",
        profile:
          "bg-white/15 shadow-[inset_0_1px_0_rgba(255,255,255,0.2)]",
        avatar:
          "bg-gradient-to-br from-pink-200 to-purple-200 text-[#6d2080]",
        header:
          "border-purple-100 bg-white shadow-[0_2px_10px_rgba(120,75,145,0.05)]",
        menu: "hover:bg-purple-50 text-[#75428b]",
        topAvatar:
          "bg-gradient-to-br from-pink-100 to-purple-100 text-[#75428b]",
        main: "bg-[#fff5ff]",
        dropdown:
          "border-purple-100 bg-white shadow-[0_12px_35px_rgba(100,60,120,0.16)]",
        dropdownHover: "hover:bg-purple-50 text-[#75428b]",
      };

  return (
    <div className={`min-h-0 w-full max-w-none lg:min-h-screen lg:grid lg:grid-cols-[var(--lr-sidebar-width)_minmax(0,1fr)] ${colors.main}`}>
      {open && (
        <button
          className={`fixed inset-0 z-30 lg:hidden ${colors.overlay}`}
          aria-label="Close navigation"
          onClick={() => setOpen(false)}
        />
      )}

      {/* SIDEBAR */}
      <aside
        className={`${
          open ? "translate-x-0" : "-translate-x-full"
        } fixed inset-y-0 left-0 z-40 flex flex-col transition duration-300 lg:sticky lg:top-0 lg:h-screen lg:translate-x-0 ${
          "w-[var(--lr-sidebar-width)]"
        } ${colors.sidebar}`}
      >
        {/* LOGO */}
        <div className="flex items-center justify-between px-3 py-3">
          <div className="flex min-w-0 items-center gap-2">
            <span
              className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-extrabold ${colors.logo}`}
            >
              LR
            </span>

            <div className="min-w-0">
              <p className="truncate text-[12px] font-extrabold tracking-tight">
                {APP_NAME}
              </p>

              <p className={`text-[10px] ${colors.subtitle}`}>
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
            <X size={16} />
          </button>
        </div>

        {/* NAVIGATION */}
        <nav className="flex-1 space-y-1 overflow-y-auto px-2 pb-3">
          {visibleItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === home}
              onClick={() => setOpen(false)}
              className={({ isActive }) =>
                `flex min-h-[34px] items-center gap-2.5 rounded-lg px-2.5 py-2 text-[12px] font-semibold transition-all duration-200 ${
                  isActive ? colors.active : colors.inactive
                }`
              }
            >
              {icons[item.label] ?? <LayoutDashboard size={15} />}
              <span>{item.label}</span>
            </NavLink>
          ))}
        </nav>

        {!isShopTheme && (
          <div className="border-t border-white/15 px-2 py-2.5">
            <div
              className={`flex items-center gap-2 rounded-lg px-2 py-2 ${colors.profile}`}
            >
              <span
                className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[11px] font-bold ${colors.avatar}`}
              >
                {initial}
              </span>

              <div className="min-w-0">
                <p className="truncate text-[11px] font-bold">
                  {user?.name}
                </p>

                <p className={`truncate text-[9px] ${colors.subtitle}`}>
                  {user?.email || user?.mobile || user?.role}
                </p>
              </div>
            </div>
          </div>
        )}
      </aside>

      {/* MAIN CONTENT */}
      <div className="flex min-h-0 min-w-0 w-full flex-col lg:min-h-screen">
        {/* TOP HEADER */}
        <AppHeader className="px-3 sm:px-4">
          <button
            className={`rounded-lg p-1.5 lg:hidden ${colors.menu}`}
            onClick={() => setOpen((value) => !value)}
            aria-label="Toggle navigation"
          >
            <Menu size={17} />
          </button>

          <div className="ml-auto flex items-center gap-3">
            {/* ADMIN NOTIFICATION BELL */}
            {canAccessNotifications ? (
              <div className="relative">
                <button
                  type="button"
                  onClick={toggleNotifications}
                  aria-label={`Notifications${unreadCount ? `, ${unreadCount} unread` : ""}`}
                  aria-expanded={notificationOpen}
                  className={cn(headerIconActionClass, "text-[#35104d]")}
                >
                  <Bell size={17} strokeWidth={2.1} />

                  {unreadCount > 0 && (
                    <span className="absolute -right-1 -top-1 flex min-h-[16px] min-w-[16px] items-center justify-center rounded-full border-2 border-white bg-pink-500 px-1 text-[9px] font-bold leading-none text-white">
                      {unreadCount > 99 ? "99+" : unreadCount}
                    </span>
                  )}
                </button>

                {notificationOpen && (
                  <>
                    <HeaderDropdownPanel
                      closeLabel="Close notifications"
                      onClose={() => setNotificationOpen(false)}
                      className="w-[min(360px,calc(100vw-24px))] max-lg:fixed max-lg:left-3 max-lg:right-3 max-lg:top-[84px] max-lg:w-auto"
                    >
                      <div className="flex items-center justify-between border-b border-purple-100 px-4 py-3">
                        <div>
                          <h3 className="text-sm font-bold text-[#35104d]">
                            Notifications
                          </h3>
                          <p className="text-[10px] text-slate-500">
                            {unreadCount} unread
                          </p>
                        </div>

                        <div className="flex items-center gap-2">
                          {unreadCount > 0 && (
                            <button
                              type="button"
                              onClick={markAllNotificationsRead}
                              disabled={markingAllRead}
                              className="flex items-center gap-1 rounded-md px-2 py-1 text-[10px] font-semibold text-purple-700 transition hover:bg-purple-50 disabled:opacity-50"
                            >
                              {markingAllRead ? (
                                <Loader2 size={12} className="animate-spin" />
                              ) : (
                                <CheckCheck size={12} />
                              )}
                              Mark all read
                            </button>
                          )}

                          <button
                            type="button"
                            onClick={() => setNotificationOpen(false)}
                            aria-label="Close notifications"
                            className="rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                          >
                            <X size={15} />
                          </button>
                        </div>
                      </div>

                      {notificationError && (
                        <div className="px-4 py-3 text-xs text-red-600">
                          {notificationError}
                          <button
                            type="button"
                            onClick={loadNotifications}
                            className="ml-2 font-semibold underline"
                          >
                            Retry
                          </button>
                        </div>
                      )}

                      {notificationLoading ? (
                        <div className="flex items-center justify-center gap-2 px-4 py-10 text-xs text-slate-500">
                          <Loader2 size={16} className="animate-spin" />
                          Loading notifications...
                        </div>
                      ) : notifications.length === 0 ? (
                        <div className="flex flex-col items-center justify-center px-4 py-10 text-center">
                          <span className="mb-2 flex h-10 w-10 items-center justify-center rounded-full bg-purple-50 text-purple-400">
                            <Bell size={18} />
                          </span>
                          <p className="text-xs font-semibold text-slate-700">
                            No notifications yet
                          </p>
                          <p className="mt-1 text-[10px] text-slate-400">
                            New updates will appear here.
                          </p>
                        </div>
                      ) : (
                        <div className="max-h-[360px] overflow-y-auto">
                          {notifications.map((notification) => (
                            <button
                              key={notification._id}
                              type="button"
                              onClick={() =>
                                markNotificationRead(notification._id)
                              }
                              className={`flex w-full gap-3 border-b border-slate-100 px-4 py-3 text-left transition hover:bg-purple-50/60 ${
                                notification.read ? "bg-white" : "bg-purple-50/50"
                              }`}
                            >
                              <span
                                className={`mt-1 flex h-7 w-7 shrink-0 items-center justify-center rounded-full ${
                                  notification.read
                                    ? "bg-slate-100 text-slate-400"
                                    : "bg-purple-100 text-purple-700"
                                }`}
                              >
                                {notification.read ? (
                                  <Check size={14} />
                                ) : (
                                  <Bell size={14} />
                                )}
                              </span>

                              <span className="min-w-0 flex-1">
                                <span className="flex items-start justify-between gap-2">
                                  <span className="text-xs font-bold text-[#35104d]">
                                    {notification.title}
                                  </span>

                                  {!notification.read && (
                                    <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-pink-500" />
                                  )}
                                </span>

                                <span className="mt-1 block text-[11px] leading-relaxed text-slate-600">
                                  {notification.body}
                                </span>

                                <span className="mt-1.5 block text-[10px] text-slate-400">
                                  {formatNotificationDate(notification.createdAt)}
                                </span>
                              </span>
                            </button>
                          ))}
                        </div>
                      )}
                    </HeaderDropdownPanel>
                  </>
                )}
              </div>
            ) : (
              <div className={cn("relative", headerIconActionClass, "text-[#35104d]")}>
                <Bell size={17} strokeWidth={2.1} />
                <span className="absolute right-[3px] top-[3px] h-1.5 w-1.5 rounded-full border border-white bg-pink-400" />
              </div>
            )}

            {/* PROFILE */}
            <div className="relative">
              <HeaderProfileButton
                initial={initial}
                name={user?.name ?? ""}
                detail={user?.email || user?.mobile || user?.role || ""}
                expanded={profileOpen}
                onClick={() => {
                  setProfileOpen((value) => !value);
                  setNotificationOpen(false);
                }}
              />

              {profileOpen && (
                <HeaderDropdownPanel
                  closeLabel="Close profile menu"
                  onClose={() => setProfileOpen(false)}
                  className="w-52"
                >
                    <div className="flex items-center gap-2.5 border-b border-slate-100 px-3 py-2.5">
                      <span
                        className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold ${colors.topAvatar}`}
                      >
                        {initial}
                      </span>

                      <div className="min-w-0">
                        <p className="truncate text-xs font-semibold text-slate-800">
                          {user?.name}
                        </p>

                        <p className="truncate text-[10px] text-slate-500">
                          {user?.email || user?.mobile || user?.role}
                        </p>
                      </div>
                    </div>

                    <Link
                      to={isShopTheme ? "/shop/profile" : "/admin/profile"}
                      onClick={() => setProfileOpen(false)}
                      className={`flex w-full items-center gap-2.5 px-3 py-2 text-[11px] leading-4 font-semibold transition ${colors.dropdownHover}`}
                      style={{ fontSize: "11px", lineHeight: "16px" }}
                    >
                      <UserRound size={14} />
                      <span style={{ fontSize: "11px", lineHeight: "16px" }}>Profile</span>
                    </Link>

                    <button
                      type="button"
                      onClick={handleLogout}
                      className={`flex w-full items-center gap-2.5 px-3 py-2 text-[11px] leading-4 font-semibold transition ${colors.dropdownHover}`}
                      style={{ fontSize: "11px", lineHeight: "16px" }}
                    >
                      <LogOut size={14} />
                      <span style={{ fontSize: "11px", lineHeight: "16px" }}>Logout</span>
                    </button>
                </HeaderDropdownPanel>
              )}
            </div>
          </div>
        </AppHeader>

        {/* PAGE CONTENT */}
        <main
          className={`min-h-0 w-full min-w-0 flex-1 lg:min-h-[calc(100vh-var(--lr-header-height))] ${
            isShopTheme
              ? "px-3 py-4 md:px-4 md:py-5 xl:px-5"
              : "px-3 py-4 md:px-4 md:py-5 xl:px-5"
          } ${colors.main}`}
        >
          <div className="mx-auto w-full min-w-0 max-w-[var(--lr-content-width)]">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
}
