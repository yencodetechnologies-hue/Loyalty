import { useEffect, useState } from "react";

const DAY_MS = 24 * 60 * 60 * 1000;

export function OfferExpiryCountdown({ expiryDate }: { expiryDate: string }) {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const expiry = new Date(expiryDate).getTime();
    const remaining = expiry - Date.now();
    if (!Number.isFinite(remaining) || remaining <= 0) return;
    if (remaining > DAY_MS) {
      const timer = window.setTimeout(() => setNow(Date.now()), remaining - DAY_MS);
      return () => window.clearTimeout(timer);
    }
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, [expiryDate, now]);

  const remaining = new Date(expiryDate).getTime() - now;
  if (!Number.isFinite(remaining) || remaining <= 0 || remaining > DAY_MS) return null;

  const totalSeconds = Math.floor(remaining / 1000);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  return <span className="font-semibold text-rose-600"> · Expires in {hours}h {minutes}m {seconds}s</span>;
}
