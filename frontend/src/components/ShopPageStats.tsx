import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import { Link } from "react-router-dom";
import "./ShopManagementPage.css";

export type ShopPageStat = {
  label: string;
  value: ReactNode;
  icon: LucideIcon;
  tone?: "purple" | "pink" | "green" | "orange";
  onClick?: () => void;
  to?: string;
};

export function ShopPageStats({ stats, label, className = "" }: { stats: ShopPageStat[]; label: string; className?: string }) {
  return (
    <section className={`shop-management-stats stats-${Math.min(stats.length, 4)} ${className}`} aria-label={`${label} summary`}>
      {stats.map(({ label: statLabel, value, icon: Icon, tone = "purple", onClick, to }) => {
        const contents = <>
          <span className="shop-management-stat-icon"><Icon size={17} /></span>
          <span className="shop-management-stat-copy"><strong>{value}</strong><span>{statLabel}</span></span>
          <span className="shop-management-stat-swoop" aria-hidden="true" />
        </>;
        if (to) return <Link to={to} className={`shop-management-stat tone-${tone} shop-management-stat-link`} key={statLabel} aria-label={`${statLabel}. Open details`}>
          {contents}
        </Link>;
        return onClick ? <button type="button" className={`shop-management-stat tone-${tone} cursor-pointer text-left`} key={statLabel} onClick={onClick} aria-label={`Show ${statLabel}`}>
          {contents}
        </button> : <article className={`shop-management-stat tone-${tone}`} key={statLabel}>{contents}</article>;
      })}
    </section>
  );
}
