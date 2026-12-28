import { ArrowUp, ChevronRight, Gift } from "lucide-react";
import { Link } from "react-router-dom";
import {
  FaInstagram,
  FaLinkedinIn,
  FaXTwitter,
  FaYoutube,
} from "react-icons/fa6";
import { APP_NAME } from "../utils/cn";
import "./AppFooter.css";

const footerLinks = [
  { to: "/", label: "Home" },
  { to: "/how-it-works", label: "How it Works" },
  { to: "/solutions", label: "Solutions" },
  { to: "/resources", label: "Resources" },
  { to: "/contact", label: "Contact" },
];

export function AppFooter() {
  return (
    <footer className="app-footer">
      <div className="app-footer__shell">
        <div className="app-footer__main">
          <Link to="/" className="app-footer__brand" aria-label={`${APP_NAME} home`}>
            <span className="app-footer__brand-icon">
              <Gift size={36} strokeWidth={1.9} />
            </span>
            <span className="app-footer__brand-copy">
              <strong>
                Loyalty <em>Rewards</em>
              </strong>
              <span>A smarter loyalty platform for shops and customers.</span>
              <i aria-hidden="true" />
            </span>
          </Link>

          <nav className="app-footer__quick-links" aria-label="Quick links">
            <h2>Quick Links</h2>
            {footerLinks.map(({ to, label }) => (
              <Link key={to} to={to}>
                <span>{label}</span>
                <ChevronRight size={15} strokeWidth={2.2} />
              </Link>
            ))}
          </nav>

          <section className="app-footer__follow" aria-labelledby="footer-follow-title">
            <h2 id="footer-follow-title">Follow Us</h2>
            <p>Stay updated with the latest features, tips, and offers.</p>
            <div className="app-footer__social">
              <a href="https://www.instagram.com/" target="_blank" rel="noreferrer" aria-label="Instagram">
                <FaInstagram />
              </a>
              <a href="https://www.linkedin.com/" target="_blank" rel="noreferrer" aria-label="LinkedIn">
                <FaLinkedinIn />
              </a>
              <a href="https://www.youtube.com/" target="_blank" rel="noreferrer" aria-label="YouTube">
                <FaYoutube />
              </a>
              <a href="https://x.com/" target="_blank" rel="noreferrer" aria-label="X">
                <FaXTwitter />
              </a>
            </div>
          </section>
        </div>

        <div className="app-footer__bottom">
          <span>© {new Date().getFullYear()} {APP_NAME}. All rights reserved.</span>
          <button type="button" onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}>
            <span>Back to Top</span>
            <span className="app-footer__top-icon"><ArrowUp size={19} strokeWidth={2.4} /></span>
          </button>
        </div>
      </div>
    </footer>
  );
}
