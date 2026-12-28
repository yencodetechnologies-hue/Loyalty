import { ArrowUp, Gift, House, Layers3, Phone, Store, Users } from "lucide-react";
import { Link } from "react-router-dom";
import { APP_NAME } from "../utils/cn";
import "./AppFooter.css";

const leftLinks = [
  { to: "/", label: "Home", icon: House },
  { to: "/contact", label: "Contact", icon: Phone },
  { to: "/customer/login", label: "Customer Login", icon: Users },
];

const rightLinks = [
  { to: "/how-it-works", label: "How it Works", icon: Layers3 },
  { to: "/shop/login", label: "Shop Login", icon: Store },
];

export function AppFooter() {
  return (
    <footer className="app-footer">
      <div className="app-footer__inner">
        <div className="app-footer__main">
          <Link to="/" className="app-footer__brand" aria-label={`${APP_NAME} home`}>
            <span className="app-footer__brand-icon"><Gift size={44} strokeWidth={1.8} /></span>
            <span className="app-footer__brand-copy">
              <strong>{APP_NAME}</strong>
              <span>A smarter loyalty platform for<br className="app-footer__desktop-break" /> shops and customers.</span>
            </span>
          </Link>

          <div className="app-footer__divider" />

          <nav className="app-footer__links" aria-label="Footer navigation">
            {[leftLinks, rightLinks].map((column, index) => (
              <div className="app-footer__link-column" key={index}>
                {column.map(({ to, label, icon: Icon }) => (
                  <Link key={to} to={to}>
                    <Icon size={34} strokeWidth={1.9} />
                    <span>{label}</span>
                  </Link>
                ))}
              </div>
            ))}
          </nav>
        </div>

        <div className="app-footer__bottom">
          <span>© {new Date().getFullYear()} {APP_NAME}. All rights reserved.</span>
          <button type="button" onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}>
            <span>Back to Top</span>
            <span className="app-footer__top-icon"><ArrowUp size={26} strokeWidth={2.2} /></span>
          </button>
        </div>
      </div>

    </footer>
  );
}
