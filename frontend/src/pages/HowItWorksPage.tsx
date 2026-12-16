
import {
  Gift,
  Heart,
  Store,
  Users,
  QrCode,
  ScanLine,
  Bell,
  CalendarDays,
  RefreshCw,
  Search,
  MousePointerClick,
  ArrowRight,
  Sparkles,
  Menu,
  X,
  Tag,
    ChevronDown,
} from "lucide-react";

import { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import "./HowItWorksPage.css";
import "./LandingPage.css";

const businessSteps = [
  {
    number: "01",
    icon: Store,
    title: "Register Your Business",
    description:
      "Create your company account and set up your business profile.",
  },
  {
    number: "02",
    icon: Tag,
    title: "Create Offers",
    description:
      'Add dynamic offers like "Buy 5, Get 1 Free", discounts, or special rewards.',
  },
  {
    number: "03",
    icon: ScanLine,
    title: "Scan & Track Purchases",
    description:
      "Scan the customer's offer QR code and record their purchases.",
  },
  {
    number: "04",
    icon: Gift,
    title: "Reward & Grow",
    description:
      "Once the offer conditions are met, customers can redeem their rewards.",
  },
];

const customerSteps = [
  {
    number: "01",
    icon: Search,
    title: "Discover Offers",
    description:
      "Explore loyalty offers from your favourite stores and brands.",
  },
  {
    number: "02",
    icon: MousePointerClick,
    title: "Choose an Offer",
    description:
      "Select an offer that interests you and start participating.",
  },
  {
    number: "03",
    icon: QrCode,
    title: "Show Your QR",
    description:
      "Visit the store, show your offer QR code, and make your purchase.",
  },
  {
    number: "04",
    icon: Gift,
    title: "Redeem Your Reward",
    description:
      "Complete the required purchases, get notified, and redeem your reward.",
  },
];

const highlights = [
  {
    icon: CalendarDays,
    title: "Flexible Validity",
    description:
      "Overall offer period and individual completion timeline.",
    color: "pink",
  },
  {
    icon: RefreshCw,
    title: "Multiple Redemption",
    description:
      "Single-use, limited-use, or repeatable offers.",
    color: "lavender",
  },
  {
    icon: Users,
    title: "Targeted Offers",
    description:
      "Create offers for all, selected, new, or existing customers.",
    color: "pink",
  },
  {
    icon: Bell,
    title: "Real-time Notifications",
    description:
      "Get updates on purchases, rewards, and expiry.",
    color: "lavender",
  },
];

function HowItWorksPage() {
  const [menuOpen, setMenuOpen] = useState(false);
  const location = useLocation();

  return (
    <div className="how-page">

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
      <section className="how-hero" id="how-hero">
        <div className="how-hero-content">
          <span className="section-pill">
            <Sparkles size={15} />
            How It Works
          </span>

          <h1>
            See How Loyalty Rewards
            <br />
            <span>Works</span> for You <Heart className="hero-heart" />
          </h1>

          <p>
            A simple and seamless way for businesses to create offers,
            track customer purchases, and reward loyalty — and for
            customers to discover, collect, and redeem rewards.
          </p>
        </div>

        <div className="how-hero-visual">
          <div className="hero-glow"></div>

          <div className="hero-gift">
            <Gift size={125} strokeWidth={1.2} />
          </div>

          <div className="hero-floating-tag">
            <Tag size={35} />
          </div>

          <div className="hero-qr">
            <QrCode size={75} />
          </div>

          <div className="hero-cup">
            <Gift size={48} />
            <span>Rewards</span>
          </div>

          <div className="hero-sparkle sparkle-one">✦</div>
          <div className="hero-sparkle sparkle-two">✧</div>
        </div>
      </section>

      {/* TWO JOURNEYS */}
      <section className="journeys-section">
        <div className="section-heading">
          <h2>
            Two Simple Journeys <span>✦</span>
          </h2>
          <p>A platform built for both businesses and customers.</p>
        </div>

        <div className="journey-cards">
          <a href="#business-steps" className="journey-card business-journey">
            <div className="journey-icon">
              <Store size={43} />
            </div>
            <div>
              <h3>For Businesses</h3>
              <p>Create offers and grow customer loyalty</p>
            </div>
            <ArrowRight className="journey-arrow" />
          </a>

          <a href="#customer-steps" className="journey-card customer-journey">
            <div className="journey-icon">
              <Users size={43} />
            </div>
            <div>
              <h3>For Customers</h3>
              <p>Discover offers, earn rewards, and redeem easily</p>
            </div>
            <ArrowRight className="journey-arrow" />
          </a>
        </div>
      </section>

      {/* BUSINESS WORKFLOW */}
      <section className="workflow-section business-workflow" id="business-steps">
        <div className="workflow-top">
          <div className="workflow-intro">
            <span className="section-pill business-pill">
              <Store size={18} />
              For Businesses
            </span>

            <h2>How It Works for Businesses</h2>
            <p>
              Set up your business, create flexible offers, and
              reward your customers in just a few steps.
            </p>
          </div>

          <div className="laptop-illustration">
            <div className="laptop-screen">
              <div className="laptop-header">
                <span>✿ Loyalty Rewards</span>
                <span>Dashboard</span>
              </div>

              <div className="laptop-body">
                <div className="laptop-sidebar">
                  <span>Overview</span>
                  <span>Offers</span>
                  <span>Customers</span>
                  <span>Rewards</span>
                </div>

                <div className="laptop-chart">
                  <strong>Business Overview</strong>
                  <div className="chart-bars">
                    {[30, 48, 38, 65, 53, 82, 70].map((height, i) => (
                      <span key={i} style={{ height: `${height}%` }}></span>
                    ))}
                  </div>
                  <div className="chart-caption">Customer engagement</div>
                </div>
              </div>
            </div>
            <div className="laptop-base"></div>
            <div className="laptop-plant">🌿</div>
          </div>
        </div>

        <div className="steps-grid">
          {businessSteps.map((step, index) => {
            const Icon = step.icon;

            return (
              <div className="step-card" key={step.number}>
                <span className="step-number">{step.number}</span>
                <Icon className="step-icon" size={37} />
                <h3>{step.title}</h3>
                <p>{step.description}</p>

                {index !== businessSteps.length - 1 && (
                  <ArrowRight className="step-arrow" size={24} />
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* CUSTOMER WORKFLOW */}
      <section className="workflow-section customer-workflow" id="customer-steps">
        <div className="workflow-top">
          <div className="workflow-intro">
            <span className="section-pill customer-pill">
              <Users size={18} />
              For Customers
            </span>

            <h2>How It Works for Customers</h2>
            <p>
              Join your favourite businesses, participate in offers,
              track your progress, and enjoy rewards.
            </p>
          </div>

          <div className="phone-illustration">
            <div className="phone-frame">
              <div className="phone-notch"></div>
              <h3>My Offer</h3>
              <div className="phone-qr">
                <QrCode size={90} />
              </div>
              <span className="phone-button">Show QR</span>
              <span className="phone-heart">♡</span>
            </div>
            <div className="phone-decoration">🌿</div>
            <div className="phone-cup">♡</div>
          </div>
        </div>

        <div className="steps-grid">
          {customerSteps.map((step, index) => {
            const Icon = step.icon;

            return (
              <div className="step-card customer-step-card" key={step.number}>
                <span className="step-number">{step.number}</span>
                <Icon className="step-icon" size={37} />
                <h3>{step.title}</h3>
                <p>{step.description}</p>

                {index !== customerSteps.length - 1 && (
                  <ArrowRight className="step-arrow" size={24} />
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* KEY HIGHLIGHTS */}
      <section className="highlights-section">
        <div className="section-heading">
          <h2>
            Key Highlights <span>✦</span>
          </h2>
        </div>

        <div className="highlights-grid">
          {highlights.map((item) => {
            const Icon = item.icon;

            return (
              <div className={`highlight-card ${item.color}`} key={item.title}>
                <Icon size={37} className="highlight-icon" />
                <h3>{item.title}</h3>
                <p>{item.description}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* FINAL CTA */}
      <section className="how-cta">
        <div className="cta-gifts">
          <Gift size={85} />
          <Gift size={53} />
          <Heart size={25} />
        </div>

        <div className="cta-content">
          <h2>Ready to Get Started?</h2>
          <p>
            Register your business today and turn every purchase
            into lasting loyalty.
          </p>
        </div>

        <a href="/shop/login" className="cta-button">
          Register Your Business
          <ArrowRight size={19} />
        </a>
      </section>

      {/* FOOTER */}
      <footer className="how-footer">
        <a href="/" className="how-logo">
          <span className="how-logo-icon">
            <Gift size={21} />
          </span>
          <span>
            Loyalty
            <strong>Rewards</strong>
          </span>
        </a>

        <p>Making every purchase more rewarding. ♡</p>
        <span>© {new Date().getFullYear()} Loyalty Rewards. All rights reserved.</span>
      </footer>

    </div>
  );
}

export default HowItWorksPage;