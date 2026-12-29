import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import "./ShopManagementPage.css";

export type ShopPageStat = {
  label: string;
  value: ReactNode;
  icon: LucideIcon;
  tone?: "purple" | "pink" | "green" | "orange";
};

export function ShopPageStats({ stats, label }: { stats: ShopPageStat[]; label: string }) {
  return (
    <section className={`shop-management-stats stats-${Math.min(stats.length, 4)}`} aria-label={`${label} summary`}>
      {stats.map(({ label: statLabel, value, icon: Icon, tone = "purple" }) => (
        <article className={`shop-management-stat tone-${tone}`} key={statLabel}>
          <span className="shop-management-stat-icon"><Icon size={17} /></span>
          <span className="shop-management-stat-copy"><strong>{value}</strong><span>{statLabel}</span></span>
          <span className="shop-management-stat-swoop" aria-hidden="true" />
        </article>
      ))}
    </section>
  );
}
