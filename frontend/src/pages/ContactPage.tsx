
import { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import {
  ArrowRight,
  Mail,
  Phone,
  Clock,
  Zap,
  Headset,
  ShieldCheck,
  Heart,
  User,
  Store,
  ChevronDown,
  Send,
  PenLine,
  Menu,
  X,
} from "lucide-react";
import {
  FaInstagram,
  FaLinkedinIn,
  FaYoutube,
} from "react-icons/fa6";
import contactHero from "../assets/ContactHero.png";
import { api } from "../services/api";
import "./ContactPage.css";

export function ContactPage() {
  const [menuOpen, setMenuOpen] = useState(false);
  const location = useLocation();

  const [formData, setFormData] = useState({
    name: "",
    email: "",
    business: "",
    subject: "",
    message: "",
  });

  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  const handleChange = (
    event: React.ChangeEvent<
      HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement
    >
  ) => {
    setFormData({
      ...formData,
      [event.target.name]: event.target.value,
    });
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setErrorMsg("");
    setSubmitting(true);
    try {
      await api.post("/contact", formData);
      setSubmitted(true);
      setFormData({
        name: "",
        email: "",
        business: "",
        subject: "",
        message: "",
      });
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { error?: { message?: string } } } })?.response?.data?.error
          ?.message || "Failed to send message. Please check your details and try again.";
      setErrorMsg(msg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="contact-page">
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

      {/* HERO SECTION */}
      <section className="contact-hero">
        <div className="contact-hero-copy">
          <div className="contact-eyebrow">
            <Mail size={20} />
            Contact Us
          </div>

          <h1>
            Let's Connect
            <Heart className="contact-title-heart" />
          </h1>

          <p>
            Have a question, need a demo, or want to
            know more about Loyalty Rewards?
            We're here to help!
          </p>

          <div className="contact-benefits">
            <div className="contact-benefit">
              <span><Zap /></span>
              <b>Quick<br />Response</b>
            </div>

            <div className="contact-benefit">
              <span><Headset /></span>
              <b>Friendly<br />Support</b>
            </div>

            <div className="contact-benefit">
              <span><ShieldCheck /></span>
              <b>Reliable<br />Assistance</b>
            </div>
          </div>
        </div>

        {/* HERO IMAGE */}
        <div className="contact-hero-art">
          <img
            src={contactHero}
            alt="Loyalty Rewards customer support illustration"
            className="contact-hero-image"
          />
        </div>
      </section>

      {/* MAIN CONTACT CONTENT */}
      <section className="contact-main">
        {/* CONTACT FORM */}
        <div className="contact-form-card">
          <h2>
            Send Us a Message
            <Heart />
          </h2>

          {!submitted ? (
            <form onSubmit={handleSubmit}>
              <div className="contact-field">
                <label htmlFor="contact-name">
                  Your Name <span>*</span>
                </label>

                <div className="contact-input-wrap">
                  <User />
                  <input
                    id="contact-name"
                    type="text"
                    name="name"
                    placeholder="Enter your name"
                    value={formData.name}
                    onChange={handleChange}
                    required
                  />
                </div>
              </div>

              <div className="contact-field">
                <label htmlFor="contact-email">
                  Business Email <span>*</span>
                </label>

                <div className="contact-input-wrap">
                  <Mail />
                  <input
                    id="contact-email"
                    type="email"
                    name="email"
                    placeholder="Enter your email"
                    value={formData.email}
                    onChange={handleChange}
                    required
                  />
                </div>
              </div>

              <div className="contact-field">
                <label htmlFor="contact-business">
                  Business Name <small>(Optional)</small>
                </label>

                <div className="contact-input-wrap">
                  <Store />
                  <input
                    id="contact-business"
                    type="text"
                    name="business"
                    placeholder="Enter your business name"
                    value={formData.business}
                    onChange={handleChange}
                  />
                </div>
              </div>

              <div className="contact-field">
                <label htmlFor="contact-subject">
                  Subject <span>*</span>
                </label>

                <div className="contact-input-wrap contact-select-wrap">
                  <select
                    id="contact-subject"
                    name="subject"
                    value={formData.subject}
                    onChange={handleChange}
                    required
                  >
                    <option value="">Select a subject</option>
                    <option value="General Inquiry">General Inquiry</option>
                    <option value="Request a Demo">Request a Demo</option>
                    <option value="Business Registration">
                      Business Registration
                    </option>
                    <option value="Technical Support">
                      Technical Support
                    </option>
                    <option value="Pricing and Plans">
                      Pricing and Plans
                    </option>
                    <option value="Partnership">Partnership</option>
                    <option value="Other">Other</option>
                  </select>
                  <ChevronDown />
                </div>
              </div>

              <div className="contact-field">
                <label htmlFor="contact-message">
                  Your Message <span>*</span>
                </label>

                <div className="contact-input-wrap contact-textarea-wrap">
                  <PenLine />
                  <textarea
                    id="contact-message"
                    name="message"
                    placeholder="Type your message here..."
                    value={formData.message}
                    onChange={handleChange}
                    required
                  />
                </div>
              </div>

              {errorMsg && (
                <p className="mb-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600" role="alert">
                  {errorMsg}
                </p>
              )}

              <button type="submit" className="contact-submit" disabled={submitting}>
                <Send />
                {submitting ? "Sending..." : "Send Message"}
              </button>
            </form>
          ) : (
            <div className="contact-success">
              <ShieldCheck />
              <h3>Thank You!</h3>
              <p>
                Your message has been prepared successfully.
                Our team will be happy to assist you.
              </p>
              <button onClick={() => setSubmitted(false)}>
                Send Another Message
              </button>
            </div>
          )}
        </div>

        {/* CONTACT INFORMATION */}
        <aside className="contact-information">
          <section className="contact-info-section">
            <h2>Get in Touch</h2>

            <p>
              Reach out to us through any of the following
              channels. We'd love to hear from you!
            </p>

            <a
              className="contact-info-card"
              href="mailto:support@loyaltyrewards.com"
            >
              <span className="contact-info-icon">
                <Mail />
              </span>

              <span className="contact-info-text">
                <b>Email Us</b>
                <small>support@loyaltyrewards.com</small>
              </span>

              <ArrowRight />
            </a>

            <a
              className="contact-info-card"
              href="tel:+919876543210"
            >
              <span className="contact-info-icon">
                <Phone />
              </span>

              <span className="contact-info-text">
                <b>Call Us</b>
                <small>+91 98765 43210</small>
              </span>

              <ArrowRight />
            </a>

            <div className="contact-info-card">
              <span className="contact-info-icon">
                <Clock />
              </span>

              <span className="contact-info-text">
                <b>Support Hours</b>
                <small>Mon – Sat, 9:00 AM – 6:00 PM (IST)</small>
              </span>

              <ArrowRight />
            </div>
          </section>

          {/* SOCIAL MEDIA */}
          <section className="contact-social-section">
            <h2>Follow Us</h2>

            <p>
              Stay updated with the latest features, tips,
              and offers.
            </p>

            <div className="contact-social-links">
              <a
                href="https://www.instagram.com/"
                target="_blank"
                rel="noreferrer"
                aria-label="Instagram"
              >
                <FaInstagram />
              </a>

              <a
                href="https://www.linkedin.com/"
                target="_blank"
                rel="noreferrer"
                aria-label="LinkedIn"
              >
                <FaLinkedinIn />
              </a>

              <a
                href="https://www.youtube.com/"
                target="_blank"
                rel="noreferrer"
                aria-label="YouTube"
              >
                <FaYoutube />
              </a>

              <a
                href="https://x.com/"
                target="_blank"
                rel="noreferrer"
                aria-label="X"
              >
                <span className="contact-x-icon">𝕏</span>
              </a>
            </div>
          </section>
        </aside>
      </section>

      {/* DECORATIVE BOTTOM */}
      <div className="contact-bottom-decoration">
        <div className="contact-bottom-wave wave-one" />
        <div className="contact-bottom-wave wave-two" />
        <span className="contact-bottom-flower flower-left">✿</span>
        <span className="contact-bottom-flower flower-right">✿</span>
      </div>
    </main>
  );
}
