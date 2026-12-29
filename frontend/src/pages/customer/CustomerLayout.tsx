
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
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-[var(--lr-sidebar-width)] flex-col overflow-y-auto bg-[linear-gradient(180deg,#81118f_0%,#86149b_48%,#711080_100%)] text-white shadow-[6px_0_20px_rgba(91,15,111,0.16)] lg:flex">

        {/* Logo */}
        <Link
          to="/customer/dashboard"
          className="flex shrink-0 items-center gap-2 px-3 py-3"
        >
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gradient-to-b from-white/40 to-purple-300/30 text-xs font-extrabold text-white">LR</span>

          <div className="min-w-0">
            <p className="truncate text-[12px] font-extrabold tracking-tight">Loyalty Rewards</p>
            <p className="text-[10px] text-purple-100/80">Customer workspace</p>
          </div>
        </Link>

        {/* Navigation */}
        <nav className="flex-1 space-y-1 overflow-y-auto px-2 pb-3">
            {navigation.map((item) => {
              const Icon = item.icon;
              const active = currentPath === item.path;

              return (
                <Link
                  key={item.path}
                  to={item.path}
                  aria-current={active ? "page" : undefined}
                  className={`flex min-h-[34px] items-center gap-2.5 rounded-lg px-2.5 py-2 text-[12px] font-semibold transition-all ${
                    active
                      ? "bg-white text-[#35104d] shadow-sm"
                      : "text-white/90 hover:bg-white/15 hover:text-white"
                  }`}
                >
                  <Icon size={15} />
                  <span>{item.label}</span>

                  {active && (
                    <span className="ml-auto h-2 w-2 rounded-full bg-purple-500" />
                  )}
                </Link>
              );
            })}
        </nav>

        <div className="shrink-0 border-t border-white/15 px-2 py-2.5">
          <div className="flex items-center gap-2 rounded-lg bg-white/15 px-2 py-2 shadow-[inset_0_1px_0_rgba(255,255,255,0.2)]">
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-gradient-to-b from-pink-200 to-purple-200 text-[11px] font-bold text-[#713b88]">{(user?.name ?? "U").slice(0, 1).toUpperCase()}</span>
            <div className="min-w-0">
              <p className="truncate text-[11px] font-bold">{user?.name}</p>
              <p className="truncate text-[9px] text-purple-100/80">{user?.email || user?.mobile || "Customer"}</p>
            </div>
          </div>
        </div>
      </aside>

      {/* Mobile Header */}
      <div className="sticky top-0 z-30 flex h-14 items-center gap-2 border-b border-purple-100 bg-white px-3 sm:h-[60px] sm:px-4 lg:hidden">
        <button
          type="button"
          onClick={() => setMobileMenuOpen((open) => !open)}
          className={cn(headerIconActionClass, "h-10 w-10 shrink-0")}
          aria-label={mobileMenuOpen ? "Close menu" : "Open menu"}
        >
          {mobileMenuOpen ? <X size={21} /> : <Menu size={21} />}
        </button>

        <div className="ml-auto flex min-w-0 items-center gap-2">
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
                className="w-[min(360px,calc(100vw-24px))] max-lg:fixed max-lg:left-3 max-lg:right-3 max-lg:top-[68px] max-lg:w-auto"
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

          <div className="relative">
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

            {profileMenuOpen && (
              <HeaderDropdownPanel
                closeLabel="Close profile menu"
                onClose={() => setProfileMenuOpen(false)}
                className="z-50 w-48 py-2"
              >
                <Link
                  to="/customer/profile"
                  role="menuitem"
                  onClick={() => setProfileMenuOpen(false)}
                  className="flex items-center gap-3 px-4 py-3 text-sm font-medium text-gray-700 transition hover:bg-purple-50 hover:text-purple-700"
                >
                  <UserRound size={17} />
                  Profile
                </Link>

                <div className="mx-3 border-t border-gray-100" />

                <button
                  type="button"
                  role="menuitem"
                  onClick={(event) => {
                    event.preventDefault();
                    event.stopPropagation();
                    void handleLogout();
                  }}
                  className="touch-manipulation flex min-h-11 w-full items-center gap-3 px-4 py-3 text-left text-sm font-semibold text-red-500 transition hover:bg-red-50"
                >
                  <LogOut size={17} />
                  Logout
                </button>
              </HeaderDropdownPanel>
            )}
          </div>
        </div>
      </div>

      {/* Mobile Navigation */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-40 bg-black/30 lg:hidden">
          <button
            type="button"
            onClick={() => setMobileMenuOpen(false)}
            className="absolute inset-0 cursor-default"
            aria-label="Close navigation"
          />
          <div className="absolute inset-y-0 left-0 z-10 flex w-[var(--lr-sidebar-width)] flex-col overflow-y-auto bg-[linear-gradient(180deg,#81118f_0%,#86149b_48%,#711080_100%)] px-2 pb-[calc(12px+env(safe-area-inset-bottom))] text-white shadow-xl">

            <div className="flex shrink-0 items-center justify-between px-1 py-3">
              <div className="flex min-w-0 items-center gap-2">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gradient-to-b from-white/40 to-purple-300/30 text-xs font-extrabold text-white">LR</span>
                <div className="min-w-0">
                  <p className="truncate text-[12px] font-extrabold tracking-tight">Loyalty Rewards</p>
                  <p className="text-[10px] text-purple-100/80">Customer workspace</p>
                </div>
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

            <nav className="flex-1 space-y-1 overflow-y-auto">
              {navigation.map((item) => {
                const Icon = item.icon;
                const active = currentPath === item.path;

                return (
                  <Link
                    key={item.path}
                    to={item.path}
                    onClick={() => setMobileMenuOpen(false)}
                    aria-current={active ? "page" : undefined}
                    className={`flex min-h-[34px] items-center gap-2.5 rounded-lg px-2.5 py-2 text-[12px] font-semibold transition-all ${
                      active
                        ? "bg-white text-[#35104d]"
                        : "text-white/90 hover:bg-white/15 hover:text-white"
                    }`}
                  >
                    <Icon size={15} />
                    {item.label}
                  </Link>
                );
              })}
            </nav>

            {/* Mobile Logout */}
            <button
              type="button"
              onClick={handleLogout}
              className="mt-3 flex min-h-11 w-full shrink-0 items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-[12px] font-semibold text-red-200 transition hover:bg-white/10"
            >
              <LogOut size={15} />
              Logout
            </button>
          </div>

        </div>
      )}

      {/* Main Content */}
      <main className="min-h-screen min-w-0 lg:ml-[var(--lr-sidebar-width)]">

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
                  className="w-[min(360px,calc(100vw-24px))] max-lg:fixed max-lg:left-3 max-lg:right-3 max-lg:top-[68px] max-lg:w-auto"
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
                    Profile
                  </Link>

                  <div className="mx-3 border-t border-gray-100" />

                  <button
                    type="button"
                    role="menuitem"
                    onClick={(event) => {
                      event.preventDefault();
                      event.stopPropagation();
                      void handleLogout();
                    }}
                    className="touch-manipulation flex min-h-11 w-full items-center gap-3 px-4 py-3 text-left text-sm font-semibold text-red-500 transition hover:bg-red-50"
                  >
                    <LogOut size={17} />
                    Logout
                  </button>
                </HeaderDropdownPanel>
              )}
            </div>
          </div>
        </AppHeader>

        <div className="mx-auto w-full max-w-[var(--lr-content-width)] min-w-0 p-3 sm:p-4">
          {children}
        </div>
      </main>
    </div>
  );
}
