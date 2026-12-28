
import { useState } from "react";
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
  MessageCircle,
} from "lucide-react";
import {
  FaInstagram,
  FaLinkedinIn,
  FaYoutube,
} from "react-icons/fa6";
import contactHero from "../assets/ContactHero.png";
import { SUPPORT_PHONE_DISPLAY, SUPPORT_PHONE_E164 } from "../constants/contact";
import { MarketingNavbar } from "../components/MarketingNavbar";
import { api } from "../services/api";
import "./ContactPage.css";

export function ContactPage() {
  const [delivery, setDelivery] = useState<{
    supportEmail: string;
    supportPhone: string;
    emailStatus: "sent" | "ready" | "failed" | "unavailable";
    whatsappStatus: "sent" | "ready" | "failed" | "unavailable";
    emailUrl: string | null;
    whatsappUrl: string | null;
  } | null>(null);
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
      const response = await api.post("/contact", formData);
      setDelivery(response.data.data);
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
      <MarketingNavbar ctaTo="/shop/login" />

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
            fetchPriority="high"
            decoding="async"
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
                {delivery?.emailStatus === "sent" || delivery?.whatsappStatus === "sent"
                  ? "Your message was sent to our support team."
                  : "Choose a channel below to send your message to our support team."}
              </p>
              <div className="contact-delivery-actions">
                {delivery?.emailStatus === "sent" ? (
                  <span><Mail size={17} /> Email sent to {delivery.supportEmail}</span>
                ) : delivery?.emailUrl ? (
                  <a href={delivery.emailUrl}><Mail size={17} /> Send email to {delivery.supportEmail}</a>
                ) : null}
                {delivery?.whatsappStatus === "sent" ? (
                  <span><MessageCircle size={17} /> WhatsApp message sent</span>
                ) : delivery?.whatsappUrl ? (
                  <a href={delivery.whatsappUrl} target="_blank" rel="noreferrer"><MessageCircle size={17} /> Send WhatsApp message</a>
                ) : null}
                {delivery?.emailStatus === "failed" || delivery?.whatsappStatus === "failed" ? (
                  <small>A delivery service could not send automatically. Use the channel buttons to retry.</small>
                ) : null}
              </div>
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
              href={`tel:${SUPPORT_PHONE_E164}`}
            >
              <span className="contact-info-icon">
                <Phone />
              </span>

              <span className="contact-info-text">
                <b>Call Us</b>
                <small>{SUPPORT_PHONE_DISPLAY}</small>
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
