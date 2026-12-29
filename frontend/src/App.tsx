
import { useEffect } from "react";
import { Navigate, Route, Routes, useLocation } from "react-router-dom";

import { ProtectedRoute } from "./routes/ProtectedRoute";
import { DashboardLayout } from "./layouts/DashboardLayout";
import { AppFooter } from "./components/AppFooter";
import { FloatingWhatsApp } from "./components/FloatingWhatsApp";
import { AppLoader } from "./components/AppLoader";

// AUTH PAGES
import { AdminLogin } from "./pages/auth/AdminLogin";
import { ShopLogin } from "./pages/auth/ShopLogin";
import { ShopRegister } from "./pages/auth/ShopRegister";
import { CustomerLogin } from "./pages/auth/CustomerLogin";
import { CustomerRegister } from "./pages/auth/CustomerRegister";
import { CustomerVerifyOtp } from "./pages/customer/CustomerVerifyOtp";

// PUBLIC WEBSITE PAGES
import { LandingPage } from "./pages/LandingPage";
import HowItWorksPage from "./pages/HowItWorksPage";
import { SolutionsPage } from "./pages/SolutionsPage";
import { ResourcesPage } from "./pages/ResourcesPage";
import { ContactPage } from "./pages/ContactPage";

// CUSTOMER PAGES
import { CustomerDashboard } from "./pages/customer/CustomerDashboard";
import { ExploreShops } from "./pages/customer/ExploreShops";
import { MyLoyaltyCards } from "./pages/customer/MyLoyaltyCards";
import { MyRewards } from "./pages/customer/MyRewards";
import { TransactionHistory } from "./pages/customer/TransactionHistory";
import Notifications from "./pages/customer/Notifications";
import CustomerProfile from "./pages/customer/CustomerProfile";

// ADMIN PAGES
import { AdminDashboard } from "./pages/admin/AdminDashboard";
import { AdminShops } from "./pages/admin/AdminShops";
import { AdminShopForm } from "./pages/admin/AdminShopForm";
import { AdminShopDetail } from "./pages/admin/AdminShopDetail";
import { AdminCustomers } from "./pages/admin/AdminCustomers";
import { AdminTransactions } from "./pages/admin/AdminTransactions";
import { AdminRewards } from "./pages/admin/AdminRewards";
import { AdminReports } from "./pages/admin/AdminReports";
import { AdminSettings } from "./pages/admin/AdminSettings";
import { AdminSubscriptions } from "./pages/admin/AdminSubscriptions";
import { AdminProfile } from "./pages/admin/AdminProfile";

// SHOP OWNER PAGES
import { ShopDashboard } from "./pages/shop/ShopDashboard";
import { ShopProfile } from "./pages/shop/ShopProfile";
import { ShopOffers } from "./pages/shop/ShopOffers";
import { ShopOfferCreate } from "./pages/shop/ShopOfferCreate";
import { ShopOfferDetail } from "./pages/shop/ShopOfferDetail";
import { ShopScan } from "./pages/shop/ShopScan";
import { ShopCustomers } from "./pages/shop/ShopCustomers";
import { ShopCards } from "./pages/shop/ShopLoyaltyCards";
import { ShopRedemptions } from "./pages/shop/ShopRedemptions";
import { ShopReports } from "./pages/shop/ShopReports";
import { ShopSettings } from "./pages/shop/ShopSettings";
import { ShopSubscription } from "./pages/shop/ShopSubscription";

// ADMIN NAVIGATION
const adminItems = [
  { to: "/admin/dashboard", label: "Dashboard" },
  { to: "/admin/shops", label: "Shops" },
  { to: "/admin/customers", label: "Customers" },
  { to: "/admin/transactions", label: "Transactions" },
  { to: "/admin/rewards", label: "Rewards" },
  { to: "/admin/reports", label: "Reports" },
  { to: "/admin/subscription", label: "Subscription" },
  { to: "/admin/settings", label: "Settings" },
];

// SHOP OWNER NAVIGATION
const shopItems = [
  { to: "/shop/dashboard", label: "Dashboard" },
  { to: "/shop/offers", label: "Offers" },
  { to: "/shop/scan", label: "Scan QR" },
  { to: "/shop/customers", label: "Customers" },
  { to: "/shop/loyalty-cards", label: "Loyalty cards" },
  { to: "/shop/redemptions", label: "Redemptions" },
  { to: "/shop/reports", label: "Reports" },
  { to: "/shop/settings", label: "Settings" },
  { to: "/shop/subscription", label: "Subscription" },
];

export function App() {
  const { pathname } = useLocation();
  const isLoginPage = [
    "/admin/login",
    "/shop/login",
    "/customer/login",
  ].includes(pathname);
  const isAccountCreationPage = [
    "/shop/register",
    "/customer/register",
  ].includes(pathname);
  const isWorkspacePage = ["/admin/", "/shop/", "/customer/"].some(
    (prefix) => pathname.startsWith(prefix),
  );

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  return (
    <div className="flex min-h-screen flex-col">
      <AppLoader />
      <Routes>
      {/* PUBLIC WEBSITE */}
      <Route path="/" element={<LandingPage />} />
      <Route path="/how-it-works" element={<HowItWorksPage />} />
      <Route path="/solutions" element={<SolutionsPage />} />
      <Route path="/resources" element={<ResourcesPage />} />
      <Route path="/contact" element={<ContactPage />} />

      {/* AUTHENTICATION */}
      <Route path="/admin/login" element={<AdminLogin />} />
      <Route path="/shop/login" element={<ShopLogin />} />
      <Route path="/shop/register" element={<ShopRegister />} />

      {/* CUSTOMER AUTHENTICATION */}
      <Route path="/customer/login" element={<CustomerLogin />} />
      <Route path="/customer/register" element={<CustomerRegister />} />
      <Route
        path="/customer/verify-otp"
        element={<CustomerVerifyOtp />}
      />

      {/* CUSTOMER PORTAL */}
      <Route
        path="/customer"
        element={<Navigate to="/customer/dashboard" replace />}
      />

      <Route
        path="/customer/dashboard"
        element={<CustomerDashboard />}
      />

      <Route
        path="/customer/explore"
        element={<ExploreShops />}
      />

      <Route
        path="/customer/loyalty-cards"
        element={<MyLoyaltyCards />}
      />

      <Route
        path="/customer/rewards"
        element={<MyRewards />}
      />

      <Route
        path="/customer/history"
        element={<TransactionHistory />}
      />

      <Route
        path="/customer/notifications"
        element={<Notifications />}
      />

      <Route
        path="/customer/profile"
        element={<CustomerProfile />}
      />

      {/* SUPER ADMIN ROUTES */}
      <Route
        element={
          <ProtectedRoute
            roles={["super_admin"]}
            login="/admin/login"
          />
        }
      >
        <Route
          element={
            <DashboardLayout
              items={adminItems}
              home="/admin/dashboard"
            />
          }
        >
          <Route
            path="/admin/dashboard"
            element={<AdminDashboard />}
          />

          <Route
            path="/admin/shops"
            element={<AdminShops />}
          />

          <Route
            path="/admin/shops/add"
            element={<AdminShopForm />}
          />

          <Route
            path="/admin/shops/:id"
            element={<AdminShopDetail />}
          />

          <Route
            path="/admin/customers"
            element={<AdminCustomers />}
          />

          <Route
            path="/admin/transactions"
            element={<AdminTransactions />}
          />

          <Route
            path="/admin/rewards"
            element={<AdminRewards />}
          />

          <Route
            path="/admin/reports"
            element={<AdminReports />}
          />

          <Route
            path="/admin/settings"
            element={<AdminSettings />}
          />

          <Route
            path="/admin/subscription"
            element={<AdminSubscriptions />}
          />

          <Route
            path="/admin/profile"
            element={<AdminProfile />}
          />
        </Route>
      </Route>

      {/* SHOP OWNER AND STAFF ROUTES */}
      <Route
        element={
          <ProtectedRoute
            roles={["shop_owner", "shop_staff"]}
            login="/shop/login"
          />
        }
      >
        <Route
          element={
            <DashboardLayout
              items={shopItems}
              home="/shop/dashboard"
              theme="shop"
            />
          }
        >
          <Route
            path="/shop/dashboard"
            element={<ShopDashboard />}
          />

          <Route
            path="/shop/profile"
            element={<ShopProfile />}
          />

          <Route
            path="/shop/offers"
            element={<ShopOffers />}
          />

          <Route
            path="/shop/offers/create"
            element={<ShopOfferCreate />}
          />

          <Route
            path="/shop/offers/:id"
            element={<ShopOfferDetail />}
          />

          <Route
            path="/shop/scan"
            element={<ShopScan />}
          />

          <Route
            path="/shop/customers"
            element={<ShopCustomers />}
          />

          <Route
            path="/shop/loyalty-cards"
            element={<ShopCards />}
          />

          <Route
            path="/shop/redemptions"
            element={<ShopRedemptions />}
          />

          <Route
            path="/shop/reports"
            element={<ShopReports />}
          />

          <Route
            path="/shop/settings"
            element={<ShopSettings />}
          />

          <Route
            path="/shop/subscription"
            element={<ShopSubscription />}
          />
        </Route>
      </Route>

      {/* UNKNOWN ROUTES */}
      <Route
        path="*"
        element={<Navigate to="/admin/login" replace />}
      />
      </Routes>
      {!isLoginPage && !isAccountCreationPage && !isWorkspacePage && <AppFooter />}
      {["/", "/how-it-works", "/solutions", "/resources", "/contact"].includes(pathname) && (
        <FloatingWhatsApp />
      )}
    </div>
  );
}
