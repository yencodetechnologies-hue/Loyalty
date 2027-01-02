
import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import { cn } from "../utils/cn";
import "./DataTable.css";

export type DataTableColumn = string | {
  label: string;
  icon?: LucideIcon;
  align?: "left" | "center" | "right";
  className?: string;
};

export function DataTable({
  columns,
  rows,
  tableClassName,
  wrapperClassName,
  compact = false,
  bare = false,
}: {
  columns: DataTableColumn[];
  rows: ReactNode[][];
  tableClassName?: string;
  wrapperClassName?: string;
  compact?: boolean;
  bare?: boolean;
}) {
  return (
    <div className={cn(bare ? "w-full min-w-0" : "panel-3d w-full min-w-0 overflow-hidden rounded-2xl", wrapperClassName)}>
      <div className="w-full overflow-x-auto">
        <table className={cn("data-table w-full min-w-[680px] border-collapse text-left", compact ? "data-table-compact" : "text-sm", tableClassName)}>
          <thead className={bare ? "" : "bg-gradient-to-r from-[#f3dafa] to-[#f8e8fc] text-xs uppercase tracking-wide text-[#8616a6]"}>
            <tr>
              {columns.map((column) => {
                const label = typeof column === "string" ? column : column.label;
                const Icon = typeof column === "string" ? undefined : column.icon;
                const align = typeof column === "string" ? "left" : column.align ?? "left";
                const className = typeof column === "string" ? "" : column.className ?? "";
                return (
                <th
                  key={label}
                  className={cn("whitespace-nowrap px-5 py-4 font-bold", `align-${align}`, className)}
                >
                  <span>{Icon && <Icon size={14} aria-hidden="true" />}{label}</span>
                </th>
                );
              })}
            </tr>
          </thead>

          <tbody>
            {rows.map((row, index) => (
              <tr key={index} className={bare ? undefined : "border-t border-purple-100 bg-white/80 transition-colors hover:bg-purple-50/60"}>
                {row.map((cell, cellIndex) => (
                  <td
                    key={cellIndex}
                    className={cn("align-middle text-[#39234e]", typeof columns[cellIndex] === "string" ? "" : `align-${columns[cellIndex].align ?? "left"}`, typeof columns[cellIndex] === "string" ? "" : columns[cellIndex].className)}
                  >
                    {cell}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
