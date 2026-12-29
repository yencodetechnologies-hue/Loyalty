import type { ReactNode } from "react";
import "./ShopPageHero.css";

type ShopPageHeroProps = {
  title: string;
  description: string;
  image?: string;
  imageAlt?: string;
  imageAlignRight?: boolean;
  actions?: ReactNode;
};

export function ShopPageHero({
  title,
  description,
  image,
  imageAlt = "",
  imageAlignRight = false,
  actions,
}: ShopPageHeroProps) {
  return (
    <header className="shop-page-hero">
      <div className="shop-page-hero-copy">
        <span className="shop-page-hero-kicker">LOYALTY REWARDS</span>
        <h1>{title}</h1>
        <p>{description}</p>
        <i className="shop-page-hero-accent" aria-hidden="true" />
      </div>
      {image && (
        <img
          className={`shop-page-hero-image${imageAlignRight ? " shop-page-hero-image--flush-right" : ""}`}
          src={image}
          alt={imageAlt}
        />
      )}
      {actions && <div className="shop-page-hero-actions">{actions}</div>}
    </header>
  );
}
