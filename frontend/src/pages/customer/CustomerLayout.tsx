
import { useEffect, useRef, useState, type ReactNode } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  Gift,
  Store,
  CreditCard,
  History,
  Bell,
  UserRound,
  Sparkles,
  Menu,
  X,
  LogOut,
  Check,
  CheckCheck,
  Loader2,
} from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import {
  AppHeader,
  HeaderDropdownPanel,
  HeaderProfileButton,
  headerIconActionClass,
} from "../../components/AppHeader";
import { cn } from "../../utils/cn";
import { api, apiError } from "../../services/api";

interface CustomerLayoutProps {
  children: ReactNode;
}

interface CustomerNotificationItem {
  _id: string;
  type: string;
  title: string;
  body: string;
  read: boolean;
  createdAt: string;
}

const navigation = [
  { label: "Overview", path: "/customer/dashboard", icon: Gift },
  { label: "Explore Shops", path: "/customer/explore", icon: Store },
  { label: "My Loyalty Cards", path: "/customer/loyalty-cards", icon: CreditCard },
  { label: "My Rewards", path: "/customer/rewards", icon: Sparkles },
  { label: "History", path: "/customer/history", icon: History },
  { label: "Notifications", path: "/customer/notifications", icon: Bell },
  { label: "My Profile", path: "/customer/profile", icon: UserRound },
];

const pageTitles: Record<string, string> = {
  "/customer/dashboard": "Overview",
  "/customer/explore": "Explore Shops",
  "/customer/loyalty-cards": "My Loyalty Cards",
  "/customer/rewards": "My Rewards",
  "/customer/history": "Transaction History",
  "/customer/notifications": "Notifications",
  "/customer/profile": "My Profile",
};

export default function CustomerLayout({
  children,
}: CustomerLayoutProps) {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, logout } = useAuth();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [notificationOpen, setNotificationOpen] = useState(false);
  const [notifications, setNotifications] = useState<CustomerNotificationItem[]>([]);
  const [notificationLoading, setNotificationLoading] = useState(false);
  const [notificationError, setNotificationError] = useState("");
  const [markingAllRead, setMarkingAllRead] = useState(false);

  const profileMenuRef = useRef<HTMLDivElement>(null);

  const currentPath = location.pathname;
  const pageTitle = pageTitles[currentPath] || "My Dashboard";
  const unreadCount = notifications.filter((item) => !item.read).length;

  const loadNotifications = async () => {
    setNotificationLoading(true);
    setNotificationError("");

    try {
      const response = await api.get("/customer/notifications", {
        params: { page: 1, limit: 100 },
      });
      const items = response.data?.data?.items;
      setNotifications(Array.isArray(items) ? items : []);
    } catch (error) {
      setNotificationError(apiError(error));
    } finally {
      setNotificationLoading(false);
    }
  };

  const toggleNotifications = async () => {
    const nextOpen = !notificationOpen;
    setNotificationOpen(nextOpen);
    setProfileMenuOpen(false);

    if (nextOpen) await loadNotifications();
  };

  const markNotificationRead = async (item: CustomerNotificationItem) => {
    if (!item.read) {
      try {
        await api.post(`/customer/notifications/${item._id}/read`);
        setNotifications((current) =>
          current.map((notification) =>
            notification._id === item._id
              ? { ...notification, read: true }
              : notification
          )
        );
      } catch (error) {
        setNotificationError(apiError(error));
        return;
      }
    }

    setNotificationOpen(false);
    navigate("/customer/notifications");
  };

  const markAllNotificationsRead = async () => {
    if (unreadCount === 0 || markingAllRead) return;
    setMarkingAllRead(true);
    setNotificationError("");

    try {
      await api.post("/customer/notifications/read-all");
      setNotifications((current) => current.map((item) => ({ ...item, read: true })));
    } catch (error) {
      setNotificationError(apiError(error));
    } finally {
      setMarkingAllRead(false);
    }
  };

  const formatNotificationDate = (date: string) => {
    const parsed = new Date(date);
    if (Number.isNaN(parsed.getTime())) return "";
    return parsed.toLocaleString("en-IN", {
      day: "numeric",
      month: "short",
      hour: "numeric",
      minute: "2-digit",
    });
  };

  // Close profile dropdown when clicking outside
  useEffect(() => {
    const handleOutsideClick = (event: MouseEvent) => {
      if (
        profileMenuRef.current &&
        !profileMenuRef.current.contains(event.target as Node)
      ) {
        setProfileMenuOpen(false);
      }
    };

    document.addEventListener("mousedown", handleOutsideClick);

    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
    };
  }, []);

  // Close dropdown after navigation
  useEffect(() => {
    setProfileMenuOpen(false);
    setNotificationOpen(false);
  }, [location.pathname]);

  const handleLogout = async () => {
    try {
      await logout();
    } catch (error) {
      console.error("Logout failed:", error);
    } finally {
      setProfileMenuOpen(false);
      setMobileMenuOpen(false);
      navigate("/customer/login", { replace: true });
    }
  };

  return (
    <div className="min-h-screen bg-[#faf8ff]">

      {/* Desktop Sidebar */}
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-[200px] flex-col overflow-y-auto border-r border-white/15 bg-[linear-gradient(180deg,#81118f_0%,#86149b_48%,#711080_100%)] text-white shadow-[6px_0_20px_rgba(91,15,111,0.16)] lg:flex">

        {/* Logo */}
        <Link
          to="/customer/dashboard"
          className="flex h-[82px] shrink-0 items-center gap-3 border-b border-white/15 px-6"
        >
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-pink-400 to-purple-500 text-white">
            <Gift size={22} />
          </div>

          <div>
            <p className="text-lg font-extrabold text-white">LR</p>
            <p className="text-xs font-medium text-purple-100/80">
              Loyalty Rewards
            </p>
          </div>
        </Link>

        {/* Navigation */}
          <div className="flex-1 px-4 py-7">
          <p className="mb-4 px-3 text-[10px] font-bold uppercase tracking-[0.18em] text-purple-100/80">
            Customer Menu
          </p>

          <nav className="space-y-2">
            {navigation.map((item) => {
              const Icon = item.icon;
              const active = currentPath === item.path;

              return (
                <Link
                  key={item.path}
                  to={item.path}
                  aria-current={active ? "page" : undefined}
                  className={`flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-semibold transition-all ${
                    active
                      ? "bg-white text-[#35104d] shadow-sm"
                      : "text-white/90 hover:bg-white/15 hover:text-white"
                  }`}
                >
                  <Icon size={19} />
                  <span>{item.label}</span>

                  {active && (
                    <span className="ml-auto h-2 w-2 rounded-full bg-purple-500" />
                  )}
                </Link>
              );
            })}
          </nav>
        </div>

        {/* Promotional Card */}
        <div className="mx-4 mt-2 rounded-2xl bg-gradient-to-br from-pink-100 to-purple-100 p-4">
          <div className="mb-2 flex h-9 w-9 items-center justify-center rounded-xl bg-white text-purple-600">
            <Sparkles size={19} />
          </div>

          <p className="text-sm font-bold text-gray-800">
            Every visit counts!
          </p>

          <p className="mt-1 text-xs leading-relaxed text-gray-600">
            Keep collecting stamps and enjoy exciting rewards.
          </p>
        </div>

        {/* Desktop Sidebar Logout */}
        <div className="shrink-0 px-4 pb-5 pt-3">
          <button
            type="button"
            onClick={handleLogout}
            className="flex w-full items-center gap-3 rounded-xl px-4 py-3 text-sm font-semibold text-red-500 transition hover:bg-red-50"
          >
            <LogOut size={19} />
            Logout
          </button>
        </div>
      </aside>

      {/* Mobile Header */}
      <div className="sticky top-0 z-30 flex h-[70px] items-center justify-between border-b border-purple-100 bg-white px-5 lg:hidden">
        <Link to="/customer/dashboard" className="flex items-center gap-2">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-pink-400 to-purple-500 text-white">
            <Gift size={20} />
          </div>

            <span className="font-extrabold text-gray-800">
            Loyalty Rewards
          </span>
        </Link>

        <div className="flex items-center gap-2">
          <div className="relative">
            <button
              type="button"
              onClick={toggleNotifications}
              aria-label={`Notifications${unreadCount ? `, ${unreadCount} unread` : ""}`}
              aria-expanded={notificationOpen}
              className={cn(headerIconActionClass, "h-10 w-10", notificationOpen && "bg-purple-100 text-purple-700")}
            >
              <Bell size={18} />
              {unreadCount > 0 && (
                <span className="absolute -right-1 -top-1 flex min-h-[16px] min-w-[16px] items-center justify-center rounded-full border-2 border-white bg-pink-500 px-1 text-[9px] font-bold leading-none text-white">
                  {unreadCount > 99 ? "99+" : unreadCount}
                </span>
              )}
            </button>
            {notificationOpen && (
              <HeaderDropdownPanel
                closeLabel="Close notifications"
                onClose={() => setNotificationOpen(false)}
                className="w-[min(360px,calc(100vw-24px))]"
              >
                <div className="flex items-center justify-between border-b border-purple-100 px-4 py-3">
                  <div>
                    <h3 className="text-sm font-bold text-[#35104d]">Notifications</h3>
                    <p className="text-[10px] text-slate-500">{unreadCount} unread</p>
                  </div>
                  {unreadCount > 0 && (
                    <button
                      type="button"
                      onClick={markAllNotificationsRead}
                      disabled={markingAllRead}
                      className="flex items-center gap-1 rounded-md px-2 py-1 text-[10px] font-semibold text-purple-700 transition hover:bg-purple-50 disabled:opacity-50"
                    >
                      {markingAllRead ? <Loader2 size={12} className="animate-spin" /> : <CheckCheck size={12} />}
                      Mark all read
                    </button>
                  )}
                </div>
                {notificationError ? (
                  <div className="px-4 py-3 text-xs text-red-600">
                    {notificationError}
                    <button type="button" onClick={loadNotifications} className="ml-2 font-semibold underline">Retry</button>
                  </div>
                ) : notificationLoading ? (
                  <div className="flex items-center justify-center gap-2 px-4 py-10 text-xs text-slate-500">
                    <Loader2 size={16} className="animate-spin" /> Loading notifications...
                  </div>
                ) : notifications.length === 0 ? (
                  <p className="px-4 py-10 text-center text-xs text-slate-500">No notifications yet</p>
                ) : (
                  <div className="max-h-[360px] overflow-y-auto">
                    {notifications.map((notification) => (
                      <button
                        key={notification._id}
                        type="button"
                        onClick={() => markNotificationRead(notification)}
                        className={cn(
                          "flex w-full gap-3 border-b border-slate-100 px-4 py-3 text-left transition hover:bg-purple-50/60",
                          notification.read ? "bg-white" : "bg-purple-50/50"
                        )}
                      >
                        <span className="mt-1 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-purple-100 text-purple-700">
                          {notification.read ? <Check size={14} /> : <Bell size={14} />}
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block text-xs font-bold text-[#35104d]">{notification.title}</span>
                          <span className="mt-1 block text-[11px] leading-relaxed text-slate-600">{notification.body}</span>
                          <span className="mt-1.5 block text-[10px] text-slate-400">{formatNotificationDate(notification.createdAt)}</span>
                        </span>
                      </button>
                    ))}
                  </div>
                )}
                <Link
                  to="/customer/notifications"
                  onClick={() => setNotificationOpen(false)}
                  className="block border-t border-purple-100 px-4 py-2.5 text-center text-xs font-semibold text-purple-700 transition hover:bg-purple-50"
                >
                  View all notifications
                </Link>
              </HeaderDropdownPanel>
            )}
          </div>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((open) => !open)}
            className="rounded-xl p-2 text-gray-600 hover:bg-purple-50"
            aria-label={mobileMenuOpen ? "Close menu" : "Open menu"}
          >
            {mobileMenuOpen ? <X size={23} /> : <Menu size={23} />}
          </button>
        </div>
      </div>

      {/* Mobile Navigation */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-40 bg-black/30 lg:hidden">
          <div className="absolute inset-y-0 left-0 flex w-[280px] flex-col overflow-y-auto bg-[linear-gradient(180deg,#81118f_0%,#86149b_48%,#711080_100%)] p-5 text-white shadow-xl">

            <div className="mb-7 flex shrink-0 items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-pink-400 to-purple-500 text-white">
                  <Gift size={20} />
                </div>

                <span className="font-extrabold text-white">
                  Loyalty Rewards
                </span>
              </div>

              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                className="rounded-lg p-2 text-white hover:bg-white/15"
                aria-label="Close menu"
              >
                <X size={21} />
              </button>
            </div>

            <p className="mb-4 px-3 text-[10px] font-bold uppercase tracking-[0.18em] text-purple-100/80">
              Customer Menu
            </p>

            <nav className="space-y-2">
              {navigation.map((item) => {
                const Icon = item.icon;
                const active = currentPath === item.path;

                return (
                  <Link
                    key={item.path}
                    to={item.path}
                    onClick={() => setMobileMenuOpen(false)}
                    aria-current={active ? "page" : undefined}
                    className={`flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-semibold transition-all ${
                      active
                        ? "bg-white text-[#35104d]"
                        : "text-white/90 hover:bg-white/15 hover:text-white"
                    }`}
                  >
                    <Icon size={19} />
                    {item.label}
                  </Link>
                );
              })}
            </nav>

            {/* Mobile Logout */}
            <button
              type="button"
              onClick={handleLogout}
              className="mt-5 flex w-full shrink-0 items-center gap-3 rounded-xl px-4 py-3 text-sm font-semibold text-red-500 transition hover:bg-red-50"
            >
              <LogOut size={19} />
              Logout
            </button>
          </div>

          <button
            type="button"
            onClick={() => setMobileMenuOpen(false)}
            className="absolute inset-0 -z-10 cursor-default"
            aria-label="Close navigation"
          />
        </div>
      )}

      {/* Main Content */}
      <main className="min-h-screen lg:ml-[200px]">

        {/* Desktop Header */}
        <AppHeader className="hidden lg:flex">
          <div>
            <h1 className="text-xl font-bold text-gray-800">
              {pageTitle}
            </h1>

            <p className="mt-0.5 text-xs text-gray-400">
              Welcome to your Loyalty Rewards space
            </p>
          </div>

          <div className="flex items-center gap-3">
            {/* Notifications */}
            <div className="relative">
              <button
                type="button"
                onClick={toggleNotifications}
                aria-label={`Notifications${unreadCount ? `, ${unreadCount} unread` : ""}`}
                aria-expanded={notificationOpen}
                className={cn(
                  headerIconActionClass,
                  (currentPath === "/customer/notifications" || notificationOpen) &&
                    "bg-purple-100 text-purple-700"
                )}
              >
                <Bell size={19} />
                {unreadCount > 0 && (
                  <span className="absolute -right-1 -top-1 flex min-h-[17px] min-w-[17px] items-center justify-center rounded-full border-2 border-white bg-pink-500 px-1 text-[9px] font-bold leading-none text-white">
                    {unreadCount > 99 ? "99+" : unreadCount}
                  </span>
                )}
              </button>

              {notificationOpen && (
                <HeaderDropdownPanel
                  closeLabel="Close notifications"
                  onClose={() => setNotificationOpen(false)}
                  className="w-[min(360px,calc(100vw-24px))]"
                >
                  <div className="flex items-center justify-between border-b border-purple-100 px-4 py-3">
                    <div>
                      <h3 className="text-sm font-bold text-[#35104d]">Notifications</h3>
                      <p className="text-[10px] text-slate-500">{unreadCount} unread</p>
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
                      <p className="text-xs font-semibold text-slate-700">No notifications yet</p>
                      <p className="mt-1 text-[10px] text-slate-400">New updates will appear here.</p>
                    </div>
                  ) : (
                    <div className="max-h-[360px] overflow-y-auto">
                      {notifications.map((notification) => (
                        <button
                          key={notification._id}
                          type="button"
                          onClick={() => markNotificationRead(notification)}
                          className={cn(
                            "flex w-full gap-3 border-b border-slate-100 px-4 py-3 text-left transition hover:bg-purple-50/60",
                            notification.read ? "bg-white" : "bg-purple-50/50"
                          )}
                        >
                          <span
                            className={cn(
                              "mt-1 flex h-7 w-7 shrink-0 items-center justify-center rounded-full",
                              notification.read
                                ? "bg-slate-100 text-slate-400"
                                : "bg-purple-100 text-purple-700"
                            )}
                          >
                            {notification.read ? <Check size={14} /> : <Bell size={14} />}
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

                  <Link
                    to="/customer/notifications"
                    onClick={() => setNotificationOpen(false)}
                    className="block border-t border-purple-100 px-4 py-2.5 text-center text-xs font-semibold text-purple-700 transition hover:bg-purple-50"
                  >
                    View all notifications
                  </Link>
                </HeaderDropdownPanel>
              )}
            </div>

            {/* Profile Dropdown */}
            <div className="relative" ref={profileMenuRef}>
              <HeaderProfileButton
                initial={(user?.name ?? "U").slice(0, 1).toUpperCase()}
                name={user?.name ?? "Customer"}
                detail="Customer"
                expanded={profileMenuOpen}
                onClick={() => {
                  setProfileMenuOpen((open) => !open);
                  setNotificationOpen(false);
                }}
              />

              {/* Dropdown Menu */}
              {profileMenuOpen && (
                <HeaderDropdownPanel
                  closeLabel="Close profile menu"
                  onClose={() => setProfileMenuOpen(false)}
                  className="z-50 w-52 py-2"
                >
                  <Link
                    to="/customer/profile"
                    role="menuitem"
                    onClick={() => setProfileMenuOpen(false)}
                    className="flex items-center gap-3 px-4 py-3 text-sm font-medium text-gray-700 transition hover:bg-purple-50 hover:text-purple-700"
                  >
                    <UserRound size={17} />
                    My Profile
                  </Link>

                  <div className="mx-3 border-t border-gray-100" />

                  <button
                    type="button"
                    role="menuitem"
                    onClick={handleLogout}
                    className="flex w-full items-center gap-3 px-4 py-3 text-left text-sm font-semibold text-red-500 transition hover:bg-red-50"
                  >
                    <LogOut size={17} />
                    Logout
                  </button>
                </HeaderDropdownPanel>
              )}
            </div>
          </div>
        </AppHeader>

        <div className="mx-auto max-w-[1450px] p-5 sm:p-8">
          {children}
        </div>
      </main>
    </div>
  );
}
