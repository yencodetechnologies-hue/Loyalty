
import {
  ArrowRight,
  BookOpen,
  GraduationCap,
  Lightbulb,
  ChartNoAxesColumnIncreasing,
  Megaphone,
  CirclePlay,
  FileText,
  Heart,
  Mail,
  CheckCircle2,
  X,
  ChevronDown,
  Menu,
} from "lucide-react";

import { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import "./ResourcesPage.css";

import resourcesHero from "../assets/ResourcesHero.png";
import resourcesGuide from "../assets/ResourcesGuide.png";
import resourcesTutorial from "../assets/ResourcesTutorial.png";
import resourcesInsight from "../assets/ResourcesInsight.png";
import resourcesFooter from "../assets/ResourcesFooter.png";

/* RESOURCE CATEGORIES */

const resourceCategories = [
  { icon: BookOpen, title: "Guides" },
  { icon: GraduationCap, title: "Tutorials" },
  { icon: Lightbulb, title: "Loyalty Tips" },
  { icon: ChartNoAxesColumnIncreasing, title: "Industry Insights" },
  { icon: Megaphone, title: "Product Updates" },
  { icon: CirclePlay, title: "Webinars" },
  { icon: FileText, title: "FAQs" },
];

/* FEATURED RESOURCES */

const featuredResources = [
  {
    category: "Guide",
    title: "How to Create Effective Loyalty Offers",
    description:
      "Learn strategies to design offers that attract and retain customers.",
    image: resourcesGuide,
    visual: "store-visual",
  },
  {
    category: "Tutorial",
    title: "Setting Up QR-Based Purchase Tracking",
    description:
      "A step-by-step guide to start tracking purchases and rewarding customers.",
    image: resourcesTutorial,
    visual: "qr-visual",
  },
  {
    category: "Insight",
    title: "Top Loyalty Trends for 2026",
    description:
      "Discover the latest loyalty trends and how businesses are using them to grow.",
    image: resourcesInsight,
    visual: "growth-visual",
  },
];

export function ResourcesPage() {
  const [menuOpen, setMenuOpen] = useState(false);
  const location = useLocation();

  const [email, setEmail] = useState("");
  const [subscribed, setSubscribed] = useState(false);
  const [emailError, setEmailError] = useState("");

  const handleSubscribe = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setEmailError("Please enter a valid email address.");
      return;
    }

    // Frontend interaction only. Connect an API for actual subscriptions.
    setEmailError("");
    setSubscribed(true);
    setEmail("");
  };

  return (
    <main className="resources-page">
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
            className={
              location.pathname === "/how-it-works" ? "nav-active" : ""
            }
            onClick={() => setMenuOpen(false)}
          >
            How It Works
          </Link>

          <Link
            to="/solutions"
            className={
              location.pathname === "/solutions" ? "nav-active" : ""
            }
            onClick={() => setMenuOpen(false)}
          >
            Solutions <ChevronDown size={14} />
          </Link>

          <Link
            to="/resources"
            className={
              location.pathname === "/resources" ? "nav-active" : ""
            }
            onClick={() => setMenuOpen(false)}
          >
            Resources <ChevronDown size={14} />
          </Link>

          <Link
            to="/contact"
            className={
              location.pathname === "/contact" ? "nav-active" : ""
            }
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

      {/* HERO SECTION */}

      <section className="resources-hero">
        <div className="resources-hero-copy">
          <div className="resources-eyebrow">
            <BookOpen size={19} />
            Resources
          </div>

          <h1>
            Tips, Guides &amp; Insights
            <br />
            for <span>Business Growth</span>
            <Heart className="resources-heart" />
          </h1>

          <p>
            Explore expert resources, product guides, and
            best practices to get the most out of Loyalty Rewards.
          </p>
        </div>

        {/* HERO IMAGE */}

        <div className="resources-hero-art">
          <img
            src={resourcesHero}
            alt="Books, lightbulb and checklist representing business resources"
            className="resources-hero-image"
          />
        </div>
      </section>

      {/* RESOURCE CATEGORIES */}

      <section className="resource-categories">
        {resourceCategories.map(({ icon: Icon, title }) => (
          <article className="resource-category-card" key={title}>
            <Icon />
            <h3>{title}</h3>
          </article>
        ))}
      </section>

      {/* FEATURED RESOURCES */}

      <section className="featured-resources">
        <div className="resources-section-heading">
          <h2>
            Featured Resources
            <Heart />
          </h2>

          <p>
            Handpicked resources to help you build stronger customer loyalty.
          </p>
        </div>

        <div className="featured-resource-grid">
          {featuredResources.map(
            ({ category, title, description, image, visual }) => (
              <article className="featured-resource-card" key={title}>
                {/* FEATURED RESOURCE IMAGES */}

                <div className={`resource-card-visual ${visual}`}>
                  <img
                    src={image}
                    alt={title}
                    className="resource-card-image"
                  />
                </div>

                <div className="resource-card-content">
                  <span className={`resource-tag ${visual}`}>
                    {category}
                  </span>

                  <h3>{title}</h3>

                  <p>{description}</p>

                  <button
                    className="resource-read-button"
                    aria-label={`Read ${title}`}
                    onClick={() => {
                      alert("This resource article will be available soon.");
                    }}
                  >
                    <ArrowRight />
                  </button>
                </div>
              </article>
            )
          )}
        </div>
      </section>

      {/* NEWSLETTER */}

      <section className="resources-newsletter">
        <div className="newsletter-art">
          <img
            src={resourcesFooter}
            alt="Pink envelope with a heart"
            className="newsletter-image"
          />
        </div>

        <div className="newsletter-copy">
          <h2>
            Stay in the Loop
            <Heart />
          </h2>

          <p>
            Get the latest tips, product updates, and loyalty insights
            delivered to your inbox.
          </p>
        </div>

        <div className="newsletter-form-wrapper">
          {subscribed ? (
            <div className="newsletter-success">
              <CheckCircle2 />

              <span>Thank you! You're subscribed.</span>

              <button
                onClick={() => setSubscribed(false)}
                aria-label="Subscribe another email"
              >
                <X size={16} />
              </button>
            </div>
          ) : (
            <form
              className="newsletter-form"
              onSubmit={handleSubscribe}
            >
              <Mail />

              <input
                type="email"
                value={email}
                onChange={(event) => {
                  setEmail(event.target.value);
                  setEmailError("");
                }}
                placeholder="Enter your email"
                aria-label="Email address"
              />

              <button type="submit">
                Subscribe
              </button>
            </form>
          )}

          {emailError && (
            <p className="newsletter-error">{emailError}</p>
          )}
        </div>
      </section>
    </main>
  );
}
