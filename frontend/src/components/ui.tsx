
import {
  useState,
  type ButtonHTMLAttributes,
  type InputHTMLAttributes,
  type ReactNode,
  type SelectHTMLAttributes,
  type TextareaHTMLAttributes,
} from "react";
import { Eye, EyeOff } from "lucide-react";
import { cn } from "../utils/cn";

const fieldClass =
  "field-3d w-full rounded-xl border border-purple-200 bg-white px-3.5 py-2.5 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-purple-400 focus:ring-4 focus:ring-purple-200/40";

export function Button({
  className,
  variant = "primary",
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "secondary" | "danger" | "ghost";
}) {
  const styles = {
    primary:
      "btn-3d bg-gradient-to-b from-teal-600 to-teal-800 text-white hover:from-teal-500 hover:to-teal-700",
    secondary:
      "btn-3d border border-purple-100 bg-gradient-to-b from-white to-slate-50 text-slate-700 hover:to-purple-50",
    danger:
      "btn-3d bg-gradient-to-b from-rose-500 to-rose-700 text-white hover:from-rose-400 hover:to-rose-600",
    ghost:
      "bg-transparent text-slate-600 hover:bg-purple-50 hover:text-purple-900",
  }[variant];

  return (
    <button
      className={cn(
        "inline-flex items-center justify-center gap-2 rounded-xl px-3.5 py-2 text-sm font-semibold transition disabled:cursor-not-allowed disabled:opacity-50",
        styles,
        className
      )}
      {...props}
    />
  );
}

export function Input(props: InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      {...props}
      className={cn(
        fieldClass,
        props.type === "file"
          ? "file:mr-3 file:rounded-lg file:border-0 file:bg-purple-50 file:px-3 file:py-1 file:text-sm file:font-medium file:text-purple-800"
          : "",
        props.className
      )}
    />
  );
}

export function SearchField({
  icon,
  wrapperClassName,
  iconClassName,
  className,
  type = "text",
  ...props
}: InputHTMLAttributes<HTMLInputElement> & {
  icon?: ReactNode;
  wrapperClassName?: string;
  iconClassName?: string;
}) {
  return (
    <div className={cn("relative", wrapperClassName)}>
      {icon ? (
        <span
          aria-hidden="true"
          className={cn(
            "pointer-events-none absolute left-4 top-1/2 -translate-y-1/2",
            iconClassName
          )}
        >
          {icon}
        </span>
      ) : null}
      <input
        {...props}
        type={type}
        className={cn(icon ? "pl-11" : "", className)}
      />
    </div>
  );
}

export function PasswordInput({
  className,
  ...props
}: Omit<InputHTMLAttributes<HTMLInputElement>, "type">) {
  const [visible, setVisible] = useState(false);

  return (
    <div className="relative">
      <input
        {...props}
        type={visible ? "text" : "password"}
        className={cn(fieldClass, "pr-10", className)}
      />

      <button
        type="button"
        onClick={() => setVisible((prev) => !prev)}
        aria-label={visible ? "Hide password" : "Show password"}
        className="absolute right-2.5 top-1/2 z-10 -translate-y-1/2 rounded-md p-1 text-slate-500 transition hover:text-purple-700"
      >
        {visible ? <Eye size={18} /> : <EyeOff size={18} />}
      </button>
    </div>
  );
}

export function Textarea(props: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <textarea
      {...props}
      className={cn(fieldClass, "min-h-24 resize-y", props.className)}
    />
  );
}

export function Select(props: SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select
      {...props}
      className={cn(fieldClass, "appearance-none bg-[length:16px] pr-9", props.className)}
    />
  );
}

export function Label({ children }: { children: ReactNode }) {
  return (
    <label className="mb-1.5 block text-sm font-semibold text-slate-700">
      {children}
    </label>
  );
}

export function Card({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("panel-3d rounded-2xl p-5", className)}>
      {children}
    </div>
  );
}

export function Badge({
  children,
  tone = "slate",
}: {
  children: ReactNode;
  tone?: "slate" | "green" | "amber" | "rose";
}) {
  const map = {
    slate: "bg-slate-100 text-slate-700 ring-slate-200",
    green: "bg-emerald-50 text-emerald-800 ring-emerald-100",
    amber: "bg-amber-50 text-amber-800 ring-amber-100",
    rose: "bg-rose-50 text-rose-700 ring-rose-100",
  };

  return (
    <span
      className={cn(
        "inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize shadow-sm ring-1",
        map[tone]
      )}
    >
      {children}
    </span>
  );
}

export function PageHeader({
  title,
  subtitle,
  action,
}: {
  title: string;
  subtitle?: string;
  action?: ReactNode;
}) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
      <div>
        <p className="mb-1 text-xs font-semibold uppercase tracking-[0.16em] text-purple-700">
          Loyalty Rewards
        </p>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 md:text-[1.7rem]">
          {title}
        </h1>
        {subtitle ? (
          <p className="mt-1 max-w-2xl text-sm leading-6 text-slate-500">
            {subtitle}
          </p>
        ) : null}
      </div>
      {action}
    </div>
  );
}

export function Skeleton({ className }: { className?: string }) {
  return (
    <div
      className={cn(
        "panel-3d animate-pulse rounded-2xl bg-teal-900/8",
        className
      )}
    />
  );
}

export function EmptyState({
  title,
  body,
}: {
  title: string;
  body: string;
}) {
  return (
    <div className="panel-3d rounded-2xl border-dashed px-6 py-14 text-center">
      <div className="icon-3d mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-b from-purple-50 to-purple-100 text-lg font-bold text-purple-700">
        ·
      </div>
      <p className="font-semibold text-slate-800">{title}</p>
      <p className="mx-auto mt-1 max-w-md text-sm leading-6 text-slate-500">
        {body}
      </p>
    </div>
  );
}

export function ErrorState({ message }: { message: string }) {
  return (
    <div className="panel-3d rounded-2xl border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700">
      {message}
    </div>
  );
}

export function StatCard({
  label,
  value,
  icon,
  accent = "teal",
}: {
  label: string;
  value: string | number;
  icon?: ReactNode;
  accent?: "teal" | "amber" | "sky" | "rose";
}) {
  const accents = {
    teal: "from-teal-50 to-teal-100 text-teal-700",
    amber: "from-amber-50 to-amber-100 text-amber-700",
    sky: "from-sky-50 to-sky-100 text-sky-700",
    rose: "from-rose-50 to-rose-100 text-rose-700",
  };

  return (
    <Card className="relative overflow-hidden">
      <div className="absolute inset-x-0 top-0 h-1.5 bg-gradient-to-r from-teal-500 via-emerald-300 to-teal-700" />
      <div className="pointer-events-none absolute -right-6 -top-8 h-20 w-20 rounded-full bg-teal-200/30 blur-xl" />
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-sm font-medium text-slate-500">{label}</p>
          <p className="mt-2 text-3xl font-bold tracking-tight text-slate-900">
            {value}
          </p>
        </div>
        {icon ? (
          <span
            className={cn(
              "icon-3d flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-b",
              accents[accent]
            )}
          >
            {icon}
          </span>
        ) : null}
      </div>
    </Card>
  );
}

export function Field({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  return (
    <div>
      <Label>{label}</Label>
      {children}
    </div>
  );
}

export function Toolbar({ children }: { children: ReactNode }) {
  return (
    <div className="panel-3d mb-4 flex flex-wrap items-center gap-3 rounded-2xl p-3">
      {children}
    </div>
  );
}

export function StatusBadge({ status }: { status: string }) {
  const value = status.toLowerCase();
  const tone =
    value === "active" || value === "available" || value === "redeemed"
      ? "green"
      : value === "pending" || value === "draft"
        ? "amber"
        : value === "inactive" ||
            value === "rejected" ||
            value === "expired"
          ? "rose"
          : "slate";

  return <Badge tone={tone}>{status}</Badge>;
}

export function fieldLabel(key: string) {
  const labels: Record<string, string> = {
    name: "Name",
    ownerName: "Owner name",
    mobile: "Mobile",
    email: "Email",
    category: "Category",
    address: "Address",
    city: "City",
    state: "State",
    country: "Country",
    description: "Description",
    status: "Status",
  };

  return (
    labels[key] ??
    key.replace(/([A-Z])/g, " $1").replace(/^./, (char) => char.toUpperCase())
  );
}
