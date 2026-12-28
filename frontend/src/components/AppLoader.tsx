import { useEffect, useState } from "react";
import { Gift, LoaderCircle } from "lucide-react";
import { useLocation } from "react-router-dom";

const REQUESTS_CHANGE_EVENT = "loyalty:requests-change";

export function AppLoader() {
  const { pathname } = useLocation();
  const [requestCount, setRequestCount] = useState(0);
  const [routeLoading, setRouteLoading] = useState(true);

  useEffect(() => {
    const onRequestChange = (event: Event) => {
      setRequestCount((event as CustomEvent<number>).detail);
    };
    window.addEventListener(REQUESTS_CHANGE_EVENT, onRequestChange);
    return () => window.removeEventListener(REQUESTS_CHANGE_EVENT, onRequestChange);
  }, []);

  useEffect(() => {
    setRouteLoading(true);
    const timeout = window.setTimeout(() => setRouteLoading(false), 320);
    return () => window.clearTimeout(timeout);
  }, [pathname]);

  if (!routeLoading && requestCount === 0) return null;

  return (
    <div
      className="fixed inset-0 z-[10000] flex items-center justify-center bg-[#fff8fd]/75 px-5 backdrop-blur-[3px]"
      role="status"
      aria-live="polite"
      aria-label="Loading"
    >
      <div className="flex min-w-40 flex-col items-center gap-3 rounded-[5px] border border-[#f0d7f2] bg-white px-7 py-6 text-[#51245f] shadow-[0_14px_40px_rgba(92,39,110,0.15)]">
        <span className="grid h-12 w-12 place-items-center rounded-[5px] bg-[#f6def8] text-[#a33c9e]">
          <Gift size={25} strokeWidth={2} />
        </span>
        <span className="text-sm font-bold">Loyalty Rewards</span>
        <LoaderCircle className="animate-spin text-[#d82eaa]" size={20} />
      </div>
    </div>
  );
}
