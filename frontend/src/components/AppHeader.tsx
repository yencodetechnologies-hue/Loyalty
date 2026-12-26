import type { ButtonHTMLAttributes, ReactNode } from "react";
import { ChevronDown } from "lucide-react";
import { cn } from "../utils/cn";

export const headerIconActionClass =
  "relative inline-flex h-11 w-11 items-center justify-center rounded-xl bg-gray-50 text-gray-500 transition hover:bg-purple-50 hover:text-purple-700";

export function AppHeader({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <header
      className={cn(
        "sticky top-0 z-20 flex h-[82px] shrink-0 items-center justify-between border-b border-purple-100 bg-white/95 px-4 backdrop-blur sm:px-6 lg:px-8",
        className
      )}
    >
      {children}
    </header>
  );
}

export function HeaderProfileButton({
  initial,
  name,
  detail,
  expanded,
  onClick,
}: {
  initial: string;
  name: string;
  detail: string;
  expanded: boolean;
  onClick: ButtonHTMLAttributes<HTMLButtonElement>["onClick"];
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-expanded={expanded}
      aria-haspopup="menu"
      className={cn(
        "flex items-center gap-3 rounded-xl border px-3 py-2 transition",
        expanded
          ? "border-purple-200 bg-purple-50"
          : "border-gray-100 bg-white hover:bg-purple-50"
      )}
    >
      <span className="flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-pink-200 to-purple-200 text-sm font-bold text-purple-700">
        {initial}
      </span>
      <span className="text-left">
        <span className="block max-w-40 truncate text-sm font-bold text-gray-700">
          {name}
        </span>
        <span className="block max-w-40 truncate text-[11px] text-gray-400">
          {detail}
        </span>
      </span>
      <ChevronDown
        size={16}
        className={cn(
          "text-gray-400 transition-transform",
          expanded && "rotate-180"
        )}
      />
    </button>
  );
}

export function HeaderDropdownPanel({
  children,
  className,
  closeLabel,
  onClose,
}: {
  children: ReactNode;
  className?: string;
  closeLabel: string;
  onClose: () => void;
}) {
  return (
    <>
      <button
        type="button"
        aria-label={closeLabel}
        className="fixed inset-0 z-30 cursor-default"
        onClick={onClose}
      />
      <div
        className={cn(
          "absolute right-0 top-full z-40 mt-2 overflow-hidden rounded-xl border border-purple-100 bg-white shadow-[0_12px_35px_rgba(100,60,120,0.16)]",
          className
        )}
      >
        {children}
      </div>
    </>
  );
}
