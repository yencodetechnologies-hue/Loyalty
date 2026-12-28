import { useEffect, type ReactNode } from "react";
import { Gift, ShoppingBag, Sparkles, Store, Tag, X } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { QRCodeImage } from "../../components/QRCodeImage";
import { api, apiError } from "../../services/api";
import { ErrorState, Skeleton } from "../../components/ui";

function QrModal({ onClose, children }: { onClose: () => void; children: ReactNode }) {
  useEffect(() => {
    function closeOnEscape(event: KeyboardEvent) {
      if (event.key === "Escape") onClose();
    }
    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-[130] flex items-center justify-center bg-[#25112f]/55 p-3 backdrop-blur-[2px] sm:p-5"
      onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}
    >
      <section role="dialog" aria-modal="true" aria-label="Your shop QR" className="shop-qr-modal relative max-h-[88vh] w-full max-w-[360px] overflow-y-auto rounded-2xl bg-white p-2.5 shadow-2xl sm:p-3">
        {children}
      </section>
    </div>
  );
}

export function ShopQrPoster({ onClose }: { onClose: () => void }) {
  const query = useQuery({
    queryKey: ["shop-profile"],
    queryFn: async () => (await api.get("/shop/profile")).data.data,
  });

  if (query.isLoading) return <QrModal onClose={onClose}><Skeleton className="h-[420px]" /></QrModal>;
  if (query.isError) return <QrModal onClose={onClose}><ErrorState message={apiError(query.error)} /></QrModal>;

  const shop = query.data;
  const shopId = shop?._id;
  const shopCode = String(shop?.shopCode ?? "").toUpperCase();
  if (!shopId || !shopCode) {
    return <QrModal onClose={onClose}><ErrorState message="Your shop QR details are unavailable. Refresh the page and try again." /></QrModal>;
  }

  const shopQrValue = `${window.location.origin}/customer/explore?shopId=${encodeURIComponent(shopId)}`;

  return (
    <QrModal onClose={onClose}>
      <div className="shop-qr-actions mb-2 flex items-center justify-between gap-2">
        <p className="text-xs font-semibold text-[#6b297d]">Shop QR</p>
        <button type="button" onClick={onClose} aria-label="Close shop QR" className="grid h-7 w-7 place-items-center rounded-lg text-[#725c7a] hover:bg-purple-50">
          <X size={17} />
        </button>
      </div>

      <article className="relative mx-auto flex min-h-[440px] flex-col items-center overflow-hidden rounded-[22px] border-2 border-[#e7a5ed] bg-[radial-gradient(ellipse_at_center,_#fff_0%,_#fff7ff_53%,_#f8d9fb_100%)] px-3 pb-3 pt-0 text-center shadow-[0_8px_24px_rgba(143,55,168,0.14)]">
        <div aria-hidden="true" className="-mx-3 mb-2.5 flex h-[35px] w-[calc(100%+1.5rem)] overflow-hidden rounded-b-[19px] border-b border-white/80">
          {Array.from({ length: 9 }, (_, index) => (
            <div key={index} className={`flex-1 rounded-b-[18px] border-x border-white/75 ${index % 2 === 0 ? "bg-gradient-to-b from-[#f04bbd] to-[#d82ca6]" : "bg-gradient-to-b from-[#ec90ea] to-[#dd63df]"}`} />
          ))}
        </div>

        <span aria-hidden="true" className="pointer-events-none absolute left-3 top-16 h-8 w-8 rounded-full bg-fuchsia-200/50 blur-md" />
        <span aria-hidden="true" className="pointer-events-none absolute right-4 top-28 h-5 w-5 rounded-full bg-violet-200/70 blur-sm" />

        <div className="flex items-center gap-1.5 rounded-[12px] bg-[#f5d8f8]/90 px-2.5 py-1 text-[#701b91] shadow-sm">
          <span className="grid h-7 w-7 place-items-center rounded-[9px] bg-gradient-to-br from-[#c638c6] to-[#8529ad] text-white shadow-sm">
            <Store size={17} strokeWidth={2.4} />
          </span>
          <span className="text-sm font-extrabold">Your Shop QR</span>
        </div>
        <div className="mt-2.5 flex items-center gap-1.5 text-[#df36a8]" aria-hidden="true">
          <Sparkles size={13} fill="currentColor" />
          <h1 className="text-[clamp(1.45rem,7vw,1.9rem)] font-black leading-[1.02] tracking-tight text-[#321344]">Scan to Explore<br />Our <span className="text-[#d935a4]">Offers</span></h1>
          <Sparkles size={13} fill="currentColor" />
        </div>
        <p className="mt-1.5 max-w-[300px] text-[11px] leading-relaxed text-[#594165]">
          Scan this QR at our counter to open the shop and view current offers.
        </p>

        <div className="relative mt-2.5 grid h-[172px] w-[172px] place-items-center rounded-[23px] border-2 border-[#e9b5ed] bg-white p-2.5 shadow-[0_8px_18px_rgba(130,44,156,0.14)]">
          <span aria-hidden="true" className="pointer-events-none absolute inset-2 rounded-[16px] border-[3px] border-transparent [background:linear-gradient(white,white)_padding-box,linear-gradient(135deg,#b142d6,#e23cad)_border-box]" />
          <QRCodeImage value={shopQrValue} size={148} alt={`QR code to explore offers at ${shop.name}`} className="relative z-[1] h-[148px] w-[148px]" />
        </div>

        <div className="mt-2.5 flex w-full max-w-[300px] items-center justify-center gap-1.5 rounded-full border border-white bg-[#f0d0f7] px-2.5 py-1.5 text-[#641a88] shadow-sm">
          <Tag size={15} className="shrink-0" />
          <span className="text-[11px] font-bold">Shop Code</span>
          <span className="h-4 w-px shrink-0 bg-[#b867c8]" />
          <span className="min-w-0 break-all font-mono text-xs font-black tracking-[0.1em]">{shopCode}</span>
        </div>

        <div className="relative z-10 mt-auto flex w-full items-end justify-between pt-2 text-[#d75cc8]" aria-hidden="true">
          <Gift size={32} strokeWidth={1.5} />
          <div className="flex items-end gap-1"><span className="mb-1 h-4 w-1.5 rotate-[-28deg] rounded-full bg-[#c57bd5]" /><ShoppingBag size={30} strokeWidth={1.5} /><span className="mb-1 h-5 w-1.5 rotate-[28deg] rounded-full bg-[#e583d1]" /></div>
        </div>
        <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 z-0 h-6 rounded-t-[50%] bg-gradient-to-r from-[#d9a0ee] via-[#f4c4ec] to-[#c87ce3] opacity-70" />
      </article>
    </QrModal>
  );
}
