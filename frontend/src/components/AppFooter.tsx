import { ArrowUp, Gift } from "lucide-react";
import { Link } from "react-router-dom";
import { APP_NAME } from "../utils/cn";

export function AppFooter() {
  return (
    <footer className="mt-auto border-t border-purple-100 bg-white px-4 py-5 text-[#74647b] sm:px-6 lg:px-8">
      <div className="mx-auto flex w-full max-w-[1500px] flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <Link to="/" className="flex items-center gap-2 font-bold text-[#51245f]" aria-label={`${APP_NAME} home`}>
          <span className="flex h-8 w-8 items-center justify-center rounded-md bg-gradient-to-br from-pink-200 to-purple-200 text-[#8735a5]">
            <Gift size={16} />
          </span>
          <span>{APP_NAME}</span>
        </Link>

        <nav aria-label="Footer navigation" className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs font-semibold">
          <Link className="transition hover:text-[#8735a5]" to="/">Home</Link>
          <Link className="transition hover:text-[#8735a5]" to="/how-it-works">How it works</Link>
          <Link className="transition hover:text-[#8735a5]" to="/contact">Contact</Link>
          <Link className="transition hover:text-[#8735a5]" to="/shop/login">Shop login</Link>
          <Link className="transition hover:text-[#8735a5]" to="/customer/login">Customer login</Link>
        </nav>

        <div className="flex items-center justify-between gap-4 text-xs sm:justify-end">
          <span>© {new Date().getFullYear()} {APP_NAME}</span>
          <button type="button" onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })} className="inline-flex items-center gap-1 font-semibold text-[#8735a5] transition hover:text-[#51245f]">
            Top <ArrowUp size={14} />
          </button>
        </div>
      </div>
    </footer>
  );
}
