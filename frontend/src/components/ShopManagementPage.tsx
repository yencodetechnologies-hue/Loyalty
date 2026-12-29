import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import { Search } from "lucide-react";
import { DataPagination } from "./DataPagination";
import { ShopPageHero } from "./ShopPageHero";
import { ShopPageStats, type ShopPageStat } from "./ShopPageStats";
import "./ShopManagementPage.css";
export type { ShopPageStat } from "./ShopPageStats";

export type ShopPageColumn = {
  label: string;
  icon?: LucideIcon;
  align?: "left" | "center" | "right";
};

export type ShopPageRow = { key: string; cells: ReactNode[] };

type ShopManagementPageProps = {
  title: string;
  description: string;
  heroImage?: string;
  heroAlt?: string;
  stats: ShopPageStat[];
  search: string;
  searchPlaceholder: string;
  onSearchChange: (value: string) => void;
  filters?: ReactNode;
  actions?: ReactNode;
  columns: ShopPageColumn[];
  rows: ShopPageRow[];
  loading?: boolean;
  loadingLabel: string;
  error?: boolean;
  errorLabel?: string;
  emptyTitle: string;
  emptyDescription: string;
  page: number;
  pageCount: number;
  pageSize: number;
  itemLabel: string;
  onPageChange: (page: number) => void;
  onPageSizeChange: (size: number) => void;
  children?: ReactNode;
};

export function ShopManagementPage({
  title, description, heroImage, heroAlt = "", stats, search, searchPlaceholder,
  onSearchChange, filters, actions, columns, rows, loading, loadingLabel,
  error, errorLabel = "Please refresh and try again.", emptyTitle, emptyDescription,
  page, pageCount, pageSize, itemLabel, onPageChange, onPageSizeChange, children,
}: ShopManagementPageProps) {
  return (
    <div className="shop-management-page">
      <ShopPageHero title={title} description={description} image={heroImage} imageAlt={heroAlt} />

      <ShopPageStats stats={stats} label={title} />

      <section className="shop-management-toolbar">
        <label className="shop-management-search">
          <span className="sr-only">{searchPlaceholder}</span>
          <Search size={15} aria-hidden="true" />
          <input type="search" value={search} onChange={(event) => onSearchChange(event.target.value)} placeholder={searchPlaceholder} />
        </label>
        <div className="shop-management-toolbar-actions">{filters}{actions}</div>
      </section>

      <section className="shop-management-records">
        {loading ? <div className="shop-management-message">Loading {loadingLabel}...</div>
          : error ? <div className="shop-management-message is-error">Couldn't load {loadingLabel}. {errorLabel}</div>
          : rows.length ? (
            <div className="shop-management-table-scroll">
              <table className="shop-management-table">
                <thead><tr>{columns.map(({ label, icon: Icon, align = "left" }, index) => (
                  <th className={`align-${align} ${index === 0 ? "first-column" : ""} ${index === columns.length - 1 ? "last-column" : ""}`} key={label}>
                    <span>{Icon && <Icon size={14} aria-hidden="true" />}{label}</span>
                  </th>
                ))}</tr></thead>
                <tbody>{rows.map((row) => <tr key={row.key}>{row.cells.map((cell, index) => <td className={`align-${columns[index]?.align ?? "left"}`} key={`${row.key}-${index}`}>{cell}</td>)}</tr>)}</tbody>
              </table>
            </div>
          ) : <div className="shop-management-empty"><h2>{emptyTitle}</h2><p>{emptyDescription}</p></div>}
      </section>

      <DataPagination page={page} pageCount={pageCount} pageSize={pageSize} itemLabel={itemLabel} onPageChange={onPageChange} onPageSizeChange={onPageSizeChange} />
      {children}
    </div>
  );
}
