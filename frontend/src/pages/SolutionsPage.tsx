
import {
  ArrowRight,
  Bell,
  BriefcaseMedical,
  CalendarDays,
  ChartNoAxesColumnIncreasing,
  Coffee,
  Dumbbell,
  Flower2,
  Gift,
  Heart,
  Layers,
  LayoutGrid,
  Pill,
  QrCode,
  Repeat2,
  Settings,
  ShoppingBag,
  ShoppingCart,
  Sparkles,
  Store,
  Tag,
  Trophy,
  Users,
  CakeSlice,
  Anchor,
  ChevronDown,
  Menu,
  X,
} from "lucide-react";

import { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import heroImage from "../assets/SolutionsHero.png";
import "./SolutionsPage.css";

const overviewSolutions = [
  {
    icon: Store,
    title: "For Businesses",
    description: "Create, manage, and grow customer loyalty.",
    color: "pink",
  },
  {
    icon: Users,
    title: "For Customers",
    description: "Discover offers, track purchases, and redeem rewards.",
    color: "purple",
  },
  {
    icon: Layers,
    title: "For All Industries",
    description: "A scalable solution for businesses of any size.",
    color: "pink",
  },
  {
    icon: Settings,
    title: "Platform Capabilities",
    description: "Flexible, secure, and feature-rich.",
    color: "purple",
  },
];

const businessFeatures = [
  {
    icon: Tag,
    title: "Dynamic Offers",
    description: "Create discounts, buy-get rewards, and custom offers.",
  },
  {
    icon: Users,
    title: "Customer Targeting",
    description: "Run offers for all, selected, new, or loyal customers.",
  },
  {
    icon: CalendarDays,
    title: "Flexible Validity",
    description: "Set offer periods and individual completion timelines.",
  },
  {
    icon: Repeat2,
    title: "Multiple Redemption",
    description: "Allow single-use, limited use, or repeat rewards.",
  },
  {
    icon: ChartNoAxesColumnIncreasing,
    title: "Real-time Tracking",
    description: "Monitor performance, redemptions, and customer engagement.",
  },
  {
    icon: Anchor,
    title: "Business Growth",
    description: "Increase retention, repeat sales, and brand loyalty.",
  },
];

const customerFeatures = [
  {
    icon: Gift,
    title: "Discover Offers",
    description: "Explore loyalty offers from multiple stores and brands.",
  },
  {
    icon: QrCode,
    title: "Easy QR Purchase",
    description: "Show your QR code at the store and collect purchases.",
  },
  {
    icon: Trophy,
    title: "Earn & Redeem",
    description: "Complete the offer requirements and redeem your reward.",
  },
  {
    icon: Bell,
    title: "Stay Updated",
    description: "Get notified about new offers, rewards, and expiry reminders.",
  },
];

const industries = [
  { icon: Coffee, title: "Cafés &", subtitle: "Restaurants" },
  { icon: ShoppingBag, title: "Retail", subtitle: "Stores" },
  { icon: Flower2, title: "Salons &", subtitle: "Spas" },
  { icon: Dumbbell, title: "Gyms &", subtitle: "Fitness" },
  { icon: BriefcaseMedical, title: "Pharmacies", subtitle: "" },
  { icon: ShoppingCart, title: "Supermarkets", subtitle: "" },
  { icon: CakeSlice, title: "Bakeries", subtitle: "" },
  { icon: LayoutGrid, title: "and More...", subtitle: "" },
];

export function SolutionsPage() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [activeGuide, setActiveGuide] = useState<"business" | "customer" | null>(null);
  const location = useLocation();

  return (
    <main className="solutions-page" id="home">

      {/* NAVBAR */}
      <header className="lr-header">

        <Link
          className="lr-brand"
          to="/"
          aria-label="Loyalty Rewards home"
          onClick={() => setMenuOpen(false)}
        >
          <span className="brand-gift">🎁</span>
          <span>
            Loyalty
            <br />
            <b>Rewards</b>
            <sup>✦</sup>
          </span>
        </Link>

        <button
          className="nav-toggle"
          aria-label={menuOpen ? "Close menu" : "Open menu"}
          onClick={() => setMenuOpen(!menuOpen)}
        >
          {menuOpen ? <X /> : <Menu />}
        </button>

        <nav className={menuOpen ? "lr-nav open" : "lr-nav"}>

          <Link
            to="/"
            className={location.pathname === "/" ? "nav-active" : ""}
            onClick={() => setMenuOpen(false)}
          >
            Home
          </Link>

          <Link
            to="/how-it-works"
            className={location.pathname === "/how-it-works" ? "nav-active" : ""}
            onClick={() => setMenuOpen(false)}
          >
            How It Works
          </Link>

          <Link
            to="/solutions"
            className={location.pathname === "/solutions" ? "nav-active" : ""}
            onClick={() => setMenuOpen(false)}
          >
            Solutions <ChevronDown size={14} />
          </Link>

          <Link
            to="/resources"
            className={location.pathname === "/resources" ? "nav-active" : ""}
            onClick={() => setMenuOpen(false)}
          >
            Resources <ChevronDown size={14} />
          </Link>

          <Link
            to="/contact"
            className={location.pathname === "/contact" ? "nav-active" : ""}
            onClick={() => setMenuOpen(false)}
          >
            Contact
          </Link>

          <Link
            className="nav-cta"
            to="/shop/login"
            onClick={() => setMenuOpen(false)}
          >
            Get Started
          </Link>

        </nav>
      </header>

      {/* HERO */}
      <section className="solutions-hero">

        <div className="solutions-hero-copy">

          <div className="solutions-eyebrow">
            <Sparkles size={15} />
            Our Solutions
          </div>

          <h1>
            End-to-End Loyalty
            <br />
            for <span>Every Business</span>
            <Heart className="solutions-title-heart" />
          </h1>

          <p>
            A flexible and customizable loyalty platform that
            helps businesses create offers, engage customers,
            and build long-term relationships.
          </p>

          <div className="solutions-hero-actions">

            <Link to="/shop/login" className="solutions-primary-btn">
              Get Started
              <ArrowRight size={18} />
            </Link>

            <Link to="/how-it-works" className="solutions-outline-btn">
              See It in Action
              <span className="solutions-play">
                <ArrowRight size={15} />
              </span>
            </Link>

          </div>

        </div>

        <div className="solutions-hero-image">
          <img
            src={heroImage}
            alt="Loyalty Rewards business dashboard and customer mobile app"
          />
        </div>

      </section>

      {/* OVERVIEW */}
      <section className="solutions-overview">

        <div className="solutions-section-heading">
          <h2>
            Our Solutions
            <Heart />
          </h2>

          <p>
            Powerful, end-to-end tools for businesses and their customers.
          </p>
        </div>

        <div className="solutions-overview-grid">

          {overviewSolutions.map(({ icon: Icon, title, description, color }) => (
            <article
              className={`solutions-overview-card ${color}`}
              key={title}
            >
              <Icon />
              <h3>{title}</h3>
              <p>{description}</p>
            </article>
          ))}

        </div>

      </section>

      {/* BUSINESS SOLUTIONS */}
      <section className="solutions-feature-panel business-panel">

        <div className="solutions-panel-intro">

          <div className="solutions-panel-label pink-label">
            <Store />
            For Businesses
          </div>

          <h2>
            Grow Your Business
            <br />
            with Loyalty
          </h2>

          <p>
            Attract new customers, increase repeat purchases,
            and build lasting relationships with flexible
            loyalty and offers.
          </p>

          <button
            type="button"
            className="solutions-panel-btn"
            onClick={() => setActiveGuide("business")}
          >
            Explore Business Solution
            <ArrowRight size={17} />
          </button>

        </div>

        <div className="solutions-feature-grid business-feature-grid">

          {businessFeatures.map(({ icon: Icon, title, description }) => (
            <article className="solutions-feature-card" key={title}>
              <Icon />
              <h3>{title}</h3>
              <p>{description}</p>
            </article>
          ))}

        </div>

      </section>

      {/* CUSTOMER SOLUTIONS */}
      <section className="solutions-feature-panel customer-panel">

        <div className="solutions-panel-intro">

          <div className="solutions-panel-label purple-label">
            <Users />
            For Customers
          </div>

          <h2>
            Rewards that
            <br />
            Keep You Coming Back
            <Heart />
          </h2>

          <p>
            Discover exciting offers from your favorite stores,
            track your progress, and redeem rewards with ease.
          </p>

          <button
            type="button"
            className="solutions-panel-btn purple-btn"
            onClick={() => setActiveGuide("customer")}
          >
            Explore Customer Solution
            <ArrowRight size={17} />
          </button>

        </div>

        <div className="solutions-feature-grid customer-feature-grid">

          {customerFeatures.map(({ icon: Icon, title, description }) => (
            <article className="solutions-feature-card" key={title}>
              <Icon />
              <h3>{title}</h3>
              <p>{description}</p>
            </article>
          ))}

        </div>

      </section>

      {/* INDUSTRIES */}
      <section className="solutions-industries">

        <div className="solutions-section-heading">
          <h2>
            Built for Every Industry
            <Heart />
          </h2>

          <p>
            A versatile loyalty solution that works for businesses of all kinds.
          </p>
        </div>

        <div className="solutions-industry-grid">

          {industries.map(({ icon: Icon, title, subtitle }) => (
            <article className="solutions-industry-card" key={title}>
              <Icon />
              <h3>{title}</h3>
              {subtitle && <h3>{subtitle}</h3>}
            </article>
          ))}

        </div>

      </section>

      {/* FINAL CTA */}
      <section className="solutions-final-cta">

        <div className="solutions-cta-art">
          <Gift />
          <Heart />
          <Sparkles />
        </div>

        <div className="solutions-cta-copy">
          <h2>
            Ready to Power Your
            <br />
            <span>Business</span> with Loyalty?
          </h2>

          <p>
            Join businesses already growing with Loyalty Rewards.
          </p>
        </div>

        <Link to="/shop/login" className="solutions-cta-button">
          Get Started Today
          <ArrowRight size={19} />
        </Link>

        <Sparkles className="solutions-cta-sparkle" />

      </section>

      {activeGuide && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="solution-guide-title"
          onClick={() => setActiveGuide(null)}
        >
          <div
            className="relative w-full max-w-xl rounded-2xl bg-white p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              aria-label="Close guide"
              onClick={() => setActiveGuide(null)}
              className="absolute right-4 top-4 rounded-full p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-800"
            >
              <X size={20} />
            </button>

            <div className="mb-3 inline-flex items-center gap-2 rounded-full bg-pink-50 px-3 py-1 text-xs font-semibold text-pink-600">
              {activeGuide === "business" ? <Store size={14} /> : <Users size={14} />}
              {activeGuide === "business" ? "Business Solution Guide" : "Customer Solution Guide"}
            </div>

            <h3 id="solution-guide-title" className="text-2xl font-bold text-slate-900">
              {activeGuide === "business"
                ? "Launch Your Shop Loyalty Program in Minutes"
                : "Earn & Redeem Rewards Effortlessly"}
            </h3>

            <p className="mt-2 text-sm text-slate-600">
              {activeGuide === "business"
                ? "Follow these steps to set up your shop, publish offers, and track customer retention in real time."
                : "Here is how customers discover local shops, collect points via QR, and unlock rewards."}
            </p>

            <ol className="mt-5 space-y-3 text-sm text-slate-700">
              {(activeGuide === "business"
                ? [
                    "1. Register your shop and configure your brand profile & staff access.",
                    "2. Create stamp or points-based offers with custom validity and redemption limits.",
                    "3. Scan customer QR codes at checkout to award stamps/points instantly.",
                    "4. Track redemptions, repeat visits, and campaign ROI from your dashboard.",
                  ]
                : [
                    "1. Create your free customer account and explore participating local shops.",
                    "2. Show your personal QR code at checkout to collect stamps or points.",
                    "3. Track your progress toward rewards in real time from your wallet.",
                    "4. Redeem unlocked rewards in-store with a single tap.",
                  ]
              ).map((step) => (
                <li key={step} className="rounded-xl bg-slate-50 px-4 py-3 font-medium">
                  {step}
                </li>
              ))}
            </ol>

            <div className="mt-6 flex flex-wrap items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setActiveGuide(null)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                Close
              </button>
              <Link
                to={activeGuide === "business" ? "/shop/register" : "/customer/register"}
                className="inline-flex items-center gap-2 rounded-xl bg-pink-600 px-5 py-2 text-sm font-semibold text-white hover:bg-pink-700"
              >
                {activeGuide === "business" ? "Register Your Shop" : "Join as Customer"}
                <ArrowRight size={16} />
              </Link>
            </div>
          </div>
        </div>
      )}

    </main>
  );
}
