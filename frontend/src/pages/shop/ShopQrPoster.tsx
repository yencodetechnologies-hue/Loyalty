import { ArrowLeft, Gift, Printer, ShoppingBag, Sparkles, Store, Tag } from "lucide-react";
import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { QRCodeImage } from "../../components/QRCodeImage";
import { api, apiError } from "../../services/api";
import { Button, ErrorState, Skeleton } from "../../components/ui";

export function ShopQrPoster() {
  const query = useQuery({
    queryKey: ["shop-profile"],
    queryFn: async () => (await api.get("/shop/profile")).data.data,
  });

  if (query.isLoading) return <Skeleton className="h-[620px]" />;
  if (query.isError) return <ErrorState message={apiError(query.error)} />;

  const shop = query.data;
  const shopId = shop?._id;
  const shopCode = String(shop?.shopCode ?? "").toUpperCase();
  if (!shopId || !shopCode) {
    return <ErrorState message="Your shop QR details are unavailable. Refresh the page and try again." />;
  }

  const shopQrValue = `${window.location.origin}/customer/explore?shopId=${encodeURIComponent(shopId)}`;

  return (
    <div className="mx-auto max-w-[720px] space-y-3">
      <style>{`@media print { @page { size: A4 portrait; margin: 8mm; } body * { visibility: hidden !important; } .shop-qr-poster, .shop-qr-poster * { visibility: visible !important; } .shop-qr-poster { position: absolute !important; inset: 0 !important; width: 100% !important; min-height: 270mm !important; box-shadow: none !important; } .shop-qr-actions { display: none !important; } }`}</style>
      <div className="shop-qr-actions flex items-center justify-between">
        <Link to="/shop/dashboard" className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#692080] hover:text-fuchsia-700">
          <ArrowLeft size={15} /> Back to dashboard
        </Link>
        <Button onClick={() => window.print()} className="!h-8 !rounded-lg !px-3 !py-1.5 !text-xs !font-semibold !shadow-none">
          <Printer size={14} /> Print shop QR
        </Button>
      </div>

      <article className="shop-qr-poster relative mx-auto flex min-h-[680px] max-w-[560px] flex-col items-center overflow-hidden rounded-[34px] border-[3px] border-[#e7a5ed] bg-[radial-gradient(ellipse_at_center,_#fff_0%,_#fff7ff_53%,_#f8d9fb_100%)] px-6 pb-7 pt-0 text-center shadow-[0_18px_48px_rgba(143,55,168,0.18)] sm:min-h-[760px] sm:px-10">
        <div aria-hidden="true" className="-mx-6 mb-7 flex h-[72px] w-[calc(100%+3rem)] overflow-hidden rounded-b-[35px] border-b-2 border-white/80 sm:-mx-10 sm:w-[calc(100%+5rem)]">
          {Array.from({ length: 9 }, (_, index) => (
            <div key={index} className={`flex-1 rounded-b-[34px] border-x border-white/75 ${index % 2 === 0 ? "bg-gradient-to-b from-[#f04bbd] to-[#d82ca6]" : "bg-gradient-to-b from-[#ec90ea] to-[#dd63df]"}`} />
          ))}
        </div>

        <div className="flex items-center gap-3 rounded-[20px] bg-[#f5d8f8]/90 px-4 py-2.5 text-[#701b91] shadow-sm">
          <span className="grid h-12 w-12 place-items-center rounded-[14px] bg-gradient-to-br from-[#c638c6] to-[#8529ad] text-white shadow-md">
            <Store size={27} strokeWidth={2.4} />
          </span>
          <span className="text-xl font-extrabold sm:text-2xl">Your Shop QR</span>
        </div>
        <div className="mt-5 flex items-center gap-3 text-[#df36a8]" aria-hidden="true">
          <Sparkles size={21} fill="currentColor" />
          <h1 className="text-[clamp(2rem,6vw,3.5rem)] font-black leading-[1.04] tracking-tight text-[#321344]">Scan to Explore<br />Our <span className="text-[#d935a4]">Offers</span></h1>
          <Sparkles size={21} fill="currentColor" />
        </div>
        <p className="mt-4 max-w-[440px] text-base leading-relaxed text-[#594165] sm:text-lg">
          Scan this QR at our counter to open the shop and view current offers.
        </p>

        <div className="relative mt-6 grid h-[280px] w-[280px] place-items-center rounded-[38px] border-2 border-[#e9b5ed] bg-white p-5 shadow-[0_14px_30px_rgba(130,44,156,0.16)] sm:mt-8 sm:h-[320px] sm:w-[320px]">
          <span aria-hidden="true" className="pointer-events-none absolute inset-4 rounded-[26px] border-[5px] border-transparent [background:linear-gradient(white,white)_padding-box,linear-gradient(135deg,#b142d6,#e23cad)_border-box]" />
          <QRCodeImage value={shopQrValue} size={248} alt={`QR code to explore offers at ${shop.name}`} className="relative z-[1] h-[248px] w-[248px] sm:h-[270px] sm:w-[270px]" />
        </div>

        <div className="mt-6 flex w-full max-w-[440px] items-center justify-center gap-3 rounded-full border border-white bg-[#f0d0f7] px-4 py-3 text-[#641a88] shadow-sm sm:mt-8 sm:px-6">
          <Tag size={25} className="shrink-0" />
          <span className="text-sm font-bold sm:text-base">Shop Code</span>
          <span className="h-7 w-px shrink-0 bg-[#b867c8]" />
          <span className="min-w-0 break-all font-mono text-base font-black tracking-[0.12em] sm:text-xl sm:tracking-[0.18em]">{shopCode}</span>
        </div>

        <div className="mt-auto flex w-full items-end justify-between pt-5 text-[#d75cc8]" aria-hidden="true">
          <Gift size={62} strokeWidth={1.5} />
          <div className="flex items-end gap-1"><span className="mb-1 h-8 w-3 rotate-[-28deg] rounded-full bg-[#c57bd5]" /><ShoppingBag size={58} strokeWidth={1.5} /><span className="mb-2 h-10 w-3 rotate-[28deg] rounded-full bg-[#e583d1]" /></div>
        </div>
        <div aria-hidden="true" className="absolute inset-x-0 bottom-0 -z-0 h-10 rounded-t-[50%] bg-gradient-to-r from-[#d9a0ee] via-[#f4c4ec] to-[#c87ce3] opacity-70" />
      </article>
    </div>
  );
}
