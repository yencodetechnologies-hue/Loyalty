import { useState } from "react";
import { ChevronDown, Gift, Menu, X } from "lucide-react";
import { Link, useLocation } from "react-router-dom";

export function MarketingNavbar({ ctaTo }: { ctaTo: string }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const { pathname } = useLocation();

  const linkClass = (path: string) =>
    pathname === path ? "nav-active" : "";
  const closeMenu = () => setMenuOpen(false);

  return (
    <header className="lr-header">
      <Link
        className="lr-brand"
        to="/"
        aria-label="Loyalty Rewards home"
        onClick={closeMenu}
      >
        <span className="brand-gift text-white" aria-hidden="true">
          <Gift size={22} strokeWidth={2.2} />
        </span>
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
        onClick={() => setMenuOpen((open) => !open)}
      >
        {menuOpen ? <X /> : <Menu />}
      </button>

      <nav className={menuOpen ? "lr-nav open" : "lr-nav"}>
        <Link to="/" className={linkClass("/")} onClick={closeMenu}>
          Home
        </Link>
        <Link
          to="/how-it-works"
          className={linkClass("/how-it-works")}
          onClick={closeMenu}
        >
          How It Works
        </Link>
        <Link
          to="/solutions"
          className={linkClass("/solutions")}
          onClick={closeMenu}
        >
          Solutions <ChevronDown size={14} />
        </Link>
        <Link
          to="/resources"
          className={linkClass("/resources")}
          onClick={closeMenu}
        >
          Resources <ChevronDown size={14} />
        </Link>
        <Link
          to="/contact"
          className={linkClass("/contact")}
          onClick={closeMenu}
        >
          Contact
        </Link>
        <Link className="nav-cta" to={ctaTo} onClick={closeMenu}>
          Get Started
        </Link>
      </nav>
    </header>
  );
}
