import { Eye } from "lucide-react";
import { Link } from "react-router-dom";

type ViewActionButtonProps = { label: string } & (
  | { to: string; onClick?: never }
  | { to?: never; onClick: () => void }
);

const className = "inline-grid h-7 w-7 place-items-center rounded-md border border-[#edc9f5] text-[#a21caf] transition-colors hover:bg-[#fcf2ff] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#c25bd1]";

export function ViewActionButton(props: ViewActionButtonProps) {
  const accessibleLabel = `View ${props.label}`;
  const icon = <Eye size={14} aria-hidden="true" />;

  return props.to !== undefined
    ? <Link to={props.to} aria-label={accessibleLabel} title={accessibleLabel} className={className}>{icon}</Link>
    : <button type="button" aria-label={accessibleLabel} title={accessibleLabel} onClick={props.onClick} className={className}>{icon}</button>;
}
