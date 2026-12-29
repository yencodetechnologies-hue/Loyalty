
import {
  ArrowRight,
  Bell,
  CakeSlice,
  CalendarDays,
  ChartNoAxesColumnIncreasing,
  Check,
  ChevronLeft,
  ChevronRight,
  Coffee,
  Dumbbell,
  Flower2,
  Heart,
  LayoutGrid,
  Pill,
  Play,
  Repeat2,
  ShieldCheck,
  ShoppingBag,
  ShoppingCart,
  Sparkles,
  Store,
  Target,
  Users,
} from "lucide-react";

import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { MarketingNavbar } from "../components/MarketingNavbar";

import heroImage from "../assets/landingpage-hero.png";
import businessImage from "../assets/optimized/for-business.jpg";
import customerImage from "../assets/optimized/for-customer.jpg";

import "./LandingPage.css";
import "./HomeSectionAlignment.css";

const industries = [
  { icon: Coffee, line1: "Cafés &", line2: "Restaurants" },
  { icon: ShoppingBag, line1: "Retail", line2: "Stores" },
  { icon: Flower2, line1: "Salons &", line2: "Spas" },
  { icon: Dumbbell, line1: "Gyms &", line2: "Fitness" },
  { icon: Pill, line1: "Pharmacies", line2: "" },
  { icon: ShoppingCart, line1: "Supermarkets", line2: "" },
  { icon: CakeSlice, line1: "Bakeries", line2: "" },
  { icon: LayoutGrid, line1: "and More...", line2: "" },
];

const features = [
  {
    icon: Sparkles,
    title: "Create Dynamic Offers",
    text: "Purchase, discount, combo or custom offers.",
  },
  {
    icon: Users,
    title: "Target Customers",
    text: "For all, selected, new or loyal customers.",
  },
  {
    icon: CalendarDays,
    title: "Flexible Validity",
    text: "Set overall offer period and individual completion deadlines.",
  },
  {
    icon: Repeat2,
    title: "Multiple Redemption",
    text: "Single-use, multiple-use or limited redemptions.",
  },
  {
    icon: ChartNoAxesColumnIncreasing,
    title: "Real-time Tracking",
    text: "Monitor customer participation and redemptions.",
  },
  {
    icon: Bell,
    title: "Instant Notifications",
    text: "Keep customers updated on rewards and expiry.",
  },
];

const businessSteps = [
  "Register your business",
  "Create and customize offers",
  "Scan customer QR and record purchases",
  "Manage redemptions and track results",
];

const customerSteps = [
  "Sign up and discover offers from your favorite stores",
  "Choose an offer and show your QR",
  "Complete the required purchases",
  "Get notified and redeem your reward",
];

const quotes = [
  {
    quote:
      "Our repeat customers have increased significantly after using Loyalty Rewards. It's simple, effective, and perfect for our business!",
    name: "Nisha R.",
    role: "Cafe Owner",
  },
  {
    quote:
      "We launched our first rewards offer in minutes. Our regulars love having something special to come back for.",
    name: "Rahul M.",
    role: "Retail Owner",
  },
];

export function LandingPage() {
  const [testimonial, setTestimonial] = useState(0);

  useEffect(() => {
    if (!window.location.hash) window.scrollTo(0, 0);
  }, []);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setTestimonial((current) => (current + 1) % quotes.length);
    }, 2000);
    return () => window.clearInterval(timer);
  }, []);

  const activeQuote = quotes[testimonial];

  return (
    <main className="landing" id="home">
      {/* NAVBAR */}
      <MarketingNavbar ctaTo="/customer/login" />

      {/* HERO SECTION */}
      <section className="hero">
        <div className="hero-copy">
          <div className="eyebrow">
            <Sparkles size={15} />
            For Every Business, Big or Small
            <Sparkles size={14} />
          </div>

          <h1>
            Turn Every Purchase
            <br />
            into Lasting <span>Loyalty</span>
            <Heart className="title-heart" />
          </h1>

          <p>
            A flexible loyalty &amp; offers platform for all types
            of businesses — create offers, reward customers, and
            keep them coming back.
          </p>

          <div className="hero-actions">
            <Link
              className="button-primary"
              to="/shop/login"
            >
              Register Your Business
              <ArrowRight size={18} />
            </Link>

            <Link
              className="button-outline"
              to="/how-it-works"
            >
              <Play size={18} />
              Watch How It Works
            </Link>
          </div>

          <div className="hero-points">
            <span><Check /> Boost Repeat Sales</span>
            <span><Check /> Build Customer Loyalty</span>
            <span><Check /> Grow Your Business</span>
          </div>
        </div>

        <div className="hero-art">
          <img
            src={heroImage}
            alt="Loyalty Rewards app showing customer offers and rewards"
            fetchPriority="high"
            decoding="async"
          />
        </div>
      </section>

      {/* INDUSTRIES */}
      <section className="industries section-wrap" id="industries">
        <h2>
          Works for All Types of Businesses
          <Heart />
        </h2>

        <p className="section-subtitle">
          A single platform for multiple industries to create
          and manage loyalty offers.
        </p>

        <div className="industry-grid">
          {industries.map(({ icon: Icon, line1, line2 }) => (
            <article className="industry-card" key={line1}>
              <span><Icon /></span>

              <b>
                {line1}
                {line2 && (
                  <>
                    <br />
                    {line2}
                  </>
                )}
              </b>
            </article>
          ))}
        </div>
      </section>

      {/* FEATURES */}
      <section className="features-section section-wrap" id="features">
        <h2>
          Powerful Features for
          <span> Your Business</span>
          <span className="feature-rays">〃</span>
        </h2>

        <div className="feature-grid">
          {features.map(({ icon: Icon, title, text }) => (
            <article className="feature-item" key={title}>
              <Icon />
              <h3>{title}</h3>
              <p>{text}</p>
            </article>
          ))}
        </div>
      </section>

      {/* HOMEPAGE HOW IT WORKS PREVIEW */}
      <section className="how-section section-wrap" id="how">
        <h2>
          How Loyalty Rewards Works
          <Heart />
        </h2>

        <div className="how-grid">
          <article className="how-card business-card">
            <div className="how-label">
              <Store />
              For Businesses
            </div>

            <img
              className="how-illustration business-illustration"
              src={businessImage}
              alt="Loyalty Rewards business dashboard on a laptop"
              loading="lazy"
              decoding="async"
            />

            <ol>
              {businessSteps.map((step) => (
                <li key={step}>{step}</li>
              ))}
            </ol>
          </article>

          <article className="how-card customer-card">
            <div className="how-label">
              <Users />
              For Customers
            </div>

            <img
              className="how-illustration customer-illustration"
              src={customerImage}
              alt="Customer loyalty offer and QR code on a smartphone"
              loading="lazy"
              decoding="async"
            />

            <ol>
              {customerSteps.map((step) => (
                <li key={step}>{step}</li>
              ))}
            </ol>
          </article>
        </div>
      </section>

      {/* WHY CHOOSE US */}
      <section className="why-section section-wrap" id="why">
        <h2>
          Why Choose
          <br />
          Loyalty <span>Rewards?</span>
          <i />
        </h2>

        <div className="why-card">
          <Target />
          <b>
            Increase
            <br />
            Customer Retention
          </b>
        </div>

        <div className="why-card">
          <ChartNoAxesColumnIncreasing />
          <b>
            Drive
            <br />
            More Sales
          </b>
        </div>

        <div className="why-card">
          <Users />
          <b>
            Build
            <br />
            Long-term Relationships
          </b>
        </div>

        <div className="why-card">
          <ShieldCheck />
          <b>
            A Scalable Solution
            <br />
            for All Business Sizes
          </b>
        </div>
      </section>

      {/* TESTIMONIALS */}
      <section className="testimonial section-wrap">
        <div className="testimonial-title">
          Trusted by
          <br />
          Growing Businesses
        </div>

        <div className="quote-mark">“</div>

        <blockquote key={`quote-${testimonial}`}>
          “{activeQuote.quote}”
        </blockquote>

        <div key={`person-${testimonial}`} className="quote-person">
          <div className="avatar">
            {activeQuote.name[0]}
          </div>

          <span>
            <b>{activeQuote.name}</b>
            <small>{activeQuote.role}</small>
          </span>
        </div>

        <div className="quote-controls">
          <button
            aria-label="Previous testimonial"
            onClick={() =>
              setTestimonial(
                (testimonial + quotes.length - 1) % quotes.length
              )
            }
          >
            <ChevronLeft />
          </button>

          <button
            aria-label="Next testimonial"
            onClick={() =>
              setTestimonial(
                (testimonial + 1) % quotes.length
              )
            }
          >
            <ChevronRight />
          </button>
        </div>
      </section>

      {/* FINAL CTA */}
      <section className="final-cta section-wrap" id="contact">
        <div className="cta-gifts">
          🎁
          <span>🎀</span>
        </div>

        <div className="cta-copy">
          <h2>
            Ready to Build a Loyal
            <br />
            <span>Customer Base?</span>
          </h2>

          <p>
            Join Loyalty Rewards today and create engaging offers
            that bring customers back, again and again.
          </p>
        </div>

        <Link
          className="button-primary"
          to="/customer/login"
        >
          Get Started for Free
          <ArrowRight size={18} />
        </Link>

        <Sparkles className="cta-spark" />
      </section>
    </main>
  );
}
