
import { useState, type ReactNode } from "react";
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
} from "lucide-react";
import { useAuth } from "../../context/AuthContext";

interface CustomerLayoutProps {
  children: ReactNode;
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
  const { logout } = useAuth();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const currentPath = location.pathname;
  const pageTitle = pageTitles[currentPath] || "My Dashboard";

  const handleLogout = async () => {
    try {
      await logout();
    } catch (error) {
      console.error("Logout failed:", error);
    } finally {
      setMobileMenuOpen(false);
      navigate("/customer/login", { replace: true });
    }
  };

  return (
    <div className="min-h-screen bg-[#faf8ff]">

      {/* Desktop Sidebar */}
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-[250px] flex-col overflow-y-auto border-r border-purple-100 bg-white lg:flex">

        {/* Logo */}
        <Link
          to="/customer/dashboard"
          className="flex h-[82px] shrink-0 items-center gap-3 border-b border-purple-100 px-6"
        >
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-pink-400 to-purple-500 text-white">
            <Gift size={22} />
          </div>

          <div>
            <p className="text-lg font-extrabold text-gray-800">LR</p>
            <p className="text-xs font-medium text-gray-500">
              Loyalty Rewards
            </p>
          </div>
        </Link>

        {/* Navigation */}
        <div className="flex-1 px-4 py-7">
          <p className="mb-4 px-3 text-[10px] font-bold uppercase tracking-[0.18em] text-gray-400">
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
                      ? "bg-gradient-to-r from-pink-100 to-purple-100 text-purple-700 shadow-sm"
                      : "text-gray-500 hover:bg-purple-50 hover:text-purple-700"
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

        {/* Desktop Logout */}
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

        <button
          type="button"
          onClick={() => setMobileMenuOpen((open) => !open)}
          className="rounded-xl p-2 text-gray-600 hover:bg-purple-50"
          aria-label={mobileMenuOpen ? "Close menu" : "Open menu"}
        >
          {mobileMenuOpen ? <X size={23} /> : <Menu size={23} />}
        </button>
      </div>

      {/* Mobile Navigation */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-40 bg-black/30 lg:hidden">
          <div className="absolute inset-y-0 left-0 flex w-[280px] flex-col overflow-y-auto bg-white p-5 shadow-xl">

            <div className="mb-7 flex shrink-0 items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-pink-400 to-purple-500 text-white">
                  <Gift size={20} />
                </div>

                <span className="font-extrabold text-gray-800">
                  Loyalty Rewards
                </span>
              </div>

              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                className="rounded-lg p-2 text-gray-500 hover:bg-purple-50"
                aria-label="Close menu"
              >
                <X size={21} />
              </button>
            </div>

            <p className="mb-4 px-3 text-[10px] font-bold uppercase tracking-[0.18em] text-gray-400">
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
                        ? "bg-gradient-to-r from-pink-100 to-purple-100 text-purple-700"
                        : "text-gray-500 hover:bg-purple-50 hover:text-purple-700"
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
      <main className="min-h-screen lg:ml-[250px]">

        {/* Desktop Header */}
        <header className="sticky top-0 z-20 hidden h-[82px] items-center justify-between border-b border-purple-100 bg-white/95 px-8 backdrop-blur lg:flex">
          <div>
            <h1 className="text-xl font-bold text-gray-800">
              {pageTitle}
            </h1>

            <p className="mt-0.5 text-xs text-gray-400">
              Welcome to your Loyalty Rewards space
            </p>
          </div>

          <div className="flex items-center gap-3">
            <Link
              to="/customer/notifications"
              aria-label="Notifications"
              className={`relative rounded-xl p-3 transition ${
                currentPath === "/customer/notifications"
                  ? "bg-purple-100 text-purple-700"
                  : "bg-gray-50 text-gray-500 hover:bg-purple-50"
              }`}
            >
              <Bell size={19} />
            </Link>

            <Link
              to="/customer/profile"
              className={`flex items-center gap-3 rounded-xl border px-3 py-2 transition ${
                currentPath === "/customer/profile"
                  ? "border-purple-200 bg-purple-50"
                  : "border-gray-100 hover:bg-purple-50"
              }`}
            >
              <div className="flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-pink-200 to-purple-200 text-sm font-bold text-purple-700">
                J
              </div>

              <div>
                <p className="text-sm font-bold text-gray-700">
                  Jennifer
                </p>
                <p className="text-[11px] text-gray-400">
                  Customer
                </p>
              </div>
            </Link>
          </div>
        </header>

        <div className="mx-auto max-w-[1450px] p-5 sm:p-8">
          {children}
        </div>
      </main>
    </div>
  );
}
