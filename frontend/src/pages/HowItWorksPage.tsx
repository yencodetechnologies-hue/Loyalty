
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
  Tag,
} from "lucide-react";

import { MarketingNavbar } from "../components/MarketingNavbar";

import HowItWorksHero from "../assets/HowItWorksHero.png";
import HowItWorksBusiness from "../assets/HowItWorksBusiness.png";
import HowItWorksCustomer from "../assets/HowItWorksCustomer.png";
import GetStartedHowItWorks from "../assets/GetStartedHowItWorks.png";

import "./HowItWorksPage.css";
import "./LandingPage.css";

const businessSteps = [
  {
    number: "01",
    icon: Store,
    title: "Register Your Business",
    description: "Create your company account and set up your business profile.",
  },
  {
    number: "02",
    icon: Tag,
    title: "Create Offers",
    description: 'Add dynamic offers like "Buy 5, Get 1 Free", discounts, or special rewards.',
  },
  {
    number: "03",
    icon: ScanLine,
    title: "Scan & Track Purchases",
    description: "Scan the customer's offer QR code and record their purchases.",
  },
  {
    number: "04",
    icon: Gift,
    title: "Reward & Grow",
    description: "Once the offer conditions are met, customers can redeem their rewards.",
  },
];

const customerSteps = [
  {
    number: "01",
    icon: Search,
    title: "Discover Offers",
    description: "Explore loyalty offers from your favourite stores and brands.",
  },
  {
    number: "02",
    icon: MousePointerClick,
    title: "Choose an Offer",
    description: "Select an offer that interests you and start participating.",
  },
  {
    number: "03",
    icon: QrCode,
    title: "Show Your QR",
    description: "Visit the store, show your offer QR code, and make your purchase.",
  },
  {
    number: "04",
    icon: Gift,
    title: "Redeem Your Reward",
    description: "Complete the required purchases, get notified, and redeem your reward.",
  },
];

const highlights = [
  {
    icon: CalendarDays,
    title: "Flexible Validity",
    description: "Overall offer period and individual completion timeline.",
    color: "pink",
  },
  {
    icon: RefreshCw,
    title: "Multiple Redemption",
    description: "Single-use, limited-use, or repeatable offers.",
    color: "lavender",
  },
  {
    icon: Users,
    title: "Targeted Offers",
    description: "Create offers for all, selected, new, or existing customers.",
    color: "pink",
  },
  {
    icon: Bell,
    title: "Real-time Notifications",
    description: "Get updates on purchases, rewards, and expiry.",
    color: "lavender",
  },
];

function HowItWorksPage() {
  return (
    <div className="how-page">

      {/* NAVBAR */}
      <MarketingNavbar ctaTo="/shop/login" />

      {/* HERO */}
      <section className="how-hero" id="how-hero">
        <div className="page-container how-hero-inner">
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
            <img
              src={HowItWorksHero}
              alt="Loyalty rewards gift, QR code and coffee cup"
              className="how-hero-image"
            />
          </div>
        </div>
      </section>

      {/* TWO JOURNEYS */}
      <section className="journeys-section">
        <div className="page-container">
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
        </div>
      </section>

      {/* BUSINESS WORKFLOW */}
      <section className="workflow-section business-workflow" id="business-steps">
        <div className="page-container workflow-inner">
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
              <img
                src={HowItWorksBusiness}
                alt="Loyalty Rewards business dashboard displayed on a laptop"
                className="workflow-image"
              />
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
        </div>
      </section>

      {/* CUSTOMER WORKFLOW */}
      <section className="workflow-section customer-workflow" id="customer-steps">
        <div className="page-container workflow-inner">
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
              <img
                src={HowItWorksCustomer}
                alt="Customer loyalty offer displayed on a phone with QR code"
                className="workflow-image"
              />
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
        </div>
      </section>

      {/* KEY HIGHLIGHTS */}
<section className="highlights-section">
  <div className="page-container highlights-inner">
    <div className="section-heading">
      <h2>
        Key Highlights <span>✦</span>
      </h2>
    </div>

    <div className="highlights-grid">
      {highlights.map((item) => {
        const Icon = item.icon;

        return (
          <div
            className={`highlight-card ${item.color}`}
            key={item.title}
          >
            <Icon size={37} className="highlight-icon" />
            <h3>{item.title}</h3>
            <p>{item.description}</p>
          </div>
        );
      })}
    </div>
  </div>
</section>

      {/* FINAL CTA */}
      <section className="how-cta">
        <div className="how-section-container how-cta-inner">
          <div className="cta-gifts">
            <img
              src={GetStartedHowItWorks}
              alt="Pink and purple loyalty reward gift boxes"
              className="cta-gifts-image"
            />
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
        </div>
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

        <span>
          © {new Date().getFullYear()} Loyalty Rewards. All rights reserved.
        </span>
      </footer>
    </div>
  );
}

export default HowItWorksPage;
