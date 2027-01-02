
import { useEffect, useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Html5Qrcode, Html5QrcodeSupportedFormats } from "html5-qrcode";
import {
  Activity,
  CheckCircle2,
  CirclePlay,
  Gift,
  QrCode,
  ShoppingBasket,
  Users,
} from "lucide-react";
import { toast } from "sonner";

import scanHero from "../../assets/HowItWorksHero.png";
import { ShopPageHero } from "../../components/ShopPageHero";
import { api, apiError } from "../../services/api";
import {
  Button,
  Card,
  EmptyState,
  Field,
  Input,
  Select,
} from "../../components/ui";

type ScanOffer = {
  id: string;
  title: string;
  rewardType: string;
  required: number;
  current: number;
  remaining: number;
  rewardAvailable: boolean;
  rewardId: string | null;
  rewardDescription?: string;
  cycle?: number;
  cardStatus?: "active" | "completed";
};

type ScanData = {
  scanTicket: string;
  settings: {
    requirePurchaseConfirmation: boolean;
    allowRewardRedemption: boolean;
    minimumPurchaseAmount: number;
  };
  customer: {
    name: string;
    mobile: string;
  };
  offers: ScanOffer[];
};

export function ShopScan() {
  const [manualCode, setManualCode] = useState("");
  const [scan, setScan] = useState<ScanData | null>(null);
  const [offerId, setOfferId] = useState("");
  const [amount, setAmount] = useState("");
  const [message, setMessage] = useState("");
  const [verifying, setVerifying] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [scannerStatus, setScannerStatus] = useState<"starting" | "live" | "verifying" | "verified" | "unavailable">("starting");

  const scannerRef = useRef<Html5Qrcode | null>(null);
  const verifyingRef = useRef(false);
  const scannerLifecycleRef = useRef<Promise<void>>(Promise.resolve());
  const queryClient = useQueryClient();

  const selected = scan?.offers.find((item) => item.id === offerId) ?? scan?.offers[0];
  const scannerEnabled = !scan;
  const minimumPurchaseAmount = scan?.settings.minimumPurchaseAmount ?? 0;
  const purchaseAmountRequired = selected?.rewardType === "spend" || minimumPurchaseAmount > 0;
  const purchaseAmountValid =
    Number(amount) > 0 && Number(amount) >= minimumPurchaseAmount;

  useEffect(() => {
    if (!scannerEnabled) return;

    const element = document.getElementById("qr-reader");
    if (!element) return;

    const scanner = new Html5Qrcode("qr-reader", {
      verbose: false,
      formatsToSupport: [Html5QrcodeSupportedFormats.QR_CODE],
    });
    scannerRef.current = scanner;

    let active = true;
    let started = false;
    let handled = false;
    let failedQrValue: string | null = null;

    async function startScanner() {
      setScannerStatus("starting");
      try {
        await scanner.start(
          { facingMode: "environment" },
          {
            fps: 10,
            qrbox: (width, height) => {
              const size = Math.floor(Math.min(width, height) * 0.8);
              return { width: size, height: size };
            },
            aspectRatio: 1,
          },
          (decodedText) => {
            if (!active || handled || verifyingRef.current || decodedText === failedQrValue) return;
            handled = true;
            setScannerStatus("verifying");
            setMessage("QR detected. Verifying customer...");
            void verify(decodedText).then((success) => {
              if (!active || success) return;
              failedQrValue = decodedText;
              handled = false;
              setScannerStatus("live");
            });
          },
          () => {
            failedQrValue = null;
          }
        );

        started = true;
        if (active && !handled) setScannerStatus("live");
      } catch (error) {
        if (active) {
          setScannerStatus("unavailable");
          setMessage(error instanceof Error
            ? `Camera unavailable: ${error.message}. Allow camera access or enter the customer's code below.`
            : "Camera unavailable. Allow camera access or enter the customer's code below.");
        }
      }
    }

    const startup = scannerLifecycleRef.current.then(() => active ? startScanner() : undefined);
    return () => {
      active = false;
      const cleanup = startup.catch((error) => {
        console.error("Failed to initialize QR scanner", error);
      }).then(async () => {
        if (started) {
          try {
            await scanner.stop();
          } catch (error) {
            console.error("Failed to stop QR scanner", error);
          }
        }
        try {
          scanner.clear();
        } catch (error) {
          console.error("Failed to clear QR scanner", error);
        }
        if (scannerRef.current === scanner) scannerRef.current = null;
      });
      scannerLifecycleRef.current = cleanup;
    };
  }, [scannerEnabled]);

  async function verify(value: string): Promise<boolean> {
    const entered = value.trim();
    if (!entered) {
      toast.error("Please scan or enter a customer code.");
      return false;
    }
    try {
      verifyingRef.current = true;
      setVerifying(true);
      setMessage("Verifying customer QR...");
      const res = await api.post("/qr/verify", /^[2-9A-HJ-NP-Z]{10}$/i.test(entered)
        ? { accessCode: entered.toUpperCase() }
        : { token: entered });
      setScan(res.data.data);
      setOfferId(res.data.data.offers[0]?.id ?? "");
      setAmount("");
      setManualCode("");
      setMessage("");
      setScannerStatus("verified");
      toast.success("Customer QR verified successfully.");
      return true;
    } catch (error) {
      const errorMessage = apiError(error);
      setMessage(errorMessage);
      toast.error(errorMessage);
      return false;
    } finally {
      verifyingRef.current = false;
      setVerifying(false);
    }
  }

  async function award() {
    if (!scan || !selected) return;
    if (
      scan.settings.requirePurchaseConfirmation &&
      !window.confirm(`Confirm purchase for ${selected.title}? This will update the customer's loyalty progress.`)
    ) return;
    try {
      setProcessing(true);
      const res = await api.post("/loyalty/award-stamp", {
        scanTicket: scan.scanTicket,
        offerId: selected.id,
        confirmed: scan.settings.requirePurchaseConfirmation,
        purchaseAmount: amount ? Number(amount) : undefined,
      }, { headers: { "Idempotency-Key": crypto.randomUUID() } });
      const card = res.data.data.card;
      toast.success("Purchase recorded successfully!");
      setScan({
        ...scan,
        offers: scan.offers.map((item) => item.id === selected.id ? {
          ...item,
          current: card.current,
          remaining: card.remaining,
          rewardAvailable: card.rewardAvailable,
          rewardId: card.rewardId,
          cycle: card.cycle,
          cardStatus: card.status,
        } : item),
      });
      setAmount("");
      queryClient.invalidateQueries({ queryKey: ["shop-dashboard"] });
      queryClient.invalidateQueries({ queryKey: ["shop-cards"] });
      queryClient.invalidateQueries({ queryKey: ["shop-cards-summary"] });
      queryClient.invalidateQueries({ queryKey: ["shop-reports"] });
    } catch (error) {
      toast.error(apiError(error));
    } finally {
      setProcessing(false);
    }
  }

  async function redeem() {
    if (!scan || !selected?.rewardId) return;
    if (!scan.settings.allowRewardRedemption) {
      toast.error("Reward redemption is disabled for this shop.");
      return;
    }
    const rewardName = selected.rewardDescription || "the reward";
    if (!window.confirm(`Confirm that the customer received ${rewardName}?`)) return;
    try {
      setProcessing(true);
      const res = await api.post("/loyalty/redeem-reward", {
        scanTicket: scan.scanTicket,
        rewardId: selected.rewardId,
        confirmed: true,
      }, { headers: { "Idempotency-Key": crypto.randomUUID() } });
      toast.success("Free reward redeemed successfully!");
      setScan({
        ...scan,
        offers: scan.offers.map((item) => item.id === selected.id ? {
          ...item,
          rewardAvailable: false,
          rewardId: null,
          current: res.data.data.card.current,
          remaining: res.data.data.card.remaining,
          cycle: res.data.data.card.cycle,
          cardStatus: res.data.data.card.status,
        } : item),
      });
      queryClient.invalidateQueries({ queryKey: ["shop-dashboard"] });
      queryClient.invalidateQueries({ queryKey: ["shop-cards"] });
      queryClient.invalidateQueries({ queryKey: ["shop-cards-summary"] });
      queryClient.invalidateQueries({ queryKey: ["shop-redemptions"] });
      queryClient.invalidateQueries({ queryKey: ["shop-reports"] });
    } catch (error) {
      toast.error(apiError(error));
    } finally {
      setProcessing(false);
    }
  }

  function resetScan() {
    setScan(null);
    setOfferId("");
    setAmount("");
    setManualCode("");
    setMessage("");
  }

  const progress = selected ? Math.min(100, (selected.current / Math.max(1, selected.required)) * 100) : 0;
  const steps = [
    { number: "01", title: "Scan QR", text: "Identify the customer", icon: QrCode },
    { number: "02", title: "Record purchase", text: "Update loyalty progress", icon: ShoppingBasket },
    { number: "03", title: "Redeem reward", text: "Give the free item", icon: Gift },
  ];

  return (
    <div className="space-y-3 text-[#392044]">
      <ShopPageHero
        title="Scan Customer QR"
        description="Verify customer purchases, update loyalty progress and redeem rewards."
        image={scanHero}
        imageAlt="Customer QR rewards"
        actions={scan && <Button variant="secondary" onClick={resetScan} className="!h-7 !px-2 text-[10px]">New scan</Button>}
      />

      <section aria-label="Purchase workflow" className="grid grid-cols-1 gap-2 sm:grid-cols-3">
        {steps.map(({ number, title, text, icon: Icon }) => (
          <article key={number} className="flex min-h-[48px] items-center gap-2 rounded-[5px] border border-[#efdaf4] bg-white/80 px-2.5 py-1.5 shadow-[0_2px_8px_rgba(120,70,140,0.04)]">
            <span className="grid h-7 w-7 shrink-0 place-items-center rounded-[5px] bg-[#f9def2] text-[11px] font-bold text-[#e62a9d]">{number}</span>
            <div className="min-w-0 flex-1"><h2 className="text-[11px] font-bold text-[#351348]">{title}</h2><p className="truncate text-[9px] text-[#806b8a]">{text}</p></div>
            <Icon size={16} className="shrink-0 text-[#b12ac5]" />
          </article>
        ))}
      </section>

      <section className="grid items-stretch gap-3 lg:grid-cols-2">
        <Card className="min-w-0 rounded-[5px] border border-[#efdaf4] bg-white p-3 shadow-[0_3px_12px_rgba(120,70,140,0.05)]">
          <div className="mb-2 flex items-center justify-between gap-2">
            <div><h2 className="text-xs font-bold text-[#351348]">Scan customer code</h2><p className="text-[9px] text-[#806b8a]">Ask the customer to display their QR.</p></div>
            <span className={`inline-flex shrink-0 items-center gap-1 rounded-[5px] px-2 py-1 text-[9px] font-semibold ${scannerStatus === "live" || scannerStatus === "verified" ? "bg-[#e4f7ed] text-[#317947]" : "bg-[#f5e5fb] text-[#8d4a9e]"}`}><CirclePlay size={12} /> {scannerStatus === "live" ? "Live scanner" : scannerStatus === "verifying" ? "Verifying QR" : scannerStatus === "verified" ? "Customer verified" : scannerStatus === "starting" ? "Starting camera" : "Camera unavailable"} <span className={`h-1.5 w-1.5 rounded-full ${scannerStatus === "live" || scannerStatus === "verified" ? "bg-[#22b85a]" : "bg-[#d99024]"}`} /></span>
          </div>
          <div className="relative overflow-hidden rounded-[5px] border border-[#ead9f1] bg-[#f4eef7]">
            <div id="qr-reader" className="h-[180px] w-full overflow-hidden bg-[#f3eff1] sm:h-[200px]" />
          </div>
          <div className="mt-2">
            <form onSubmit={(event) => { event.preventDefault(); void verify(manualCode); }}>
              <Field label="Customer access code">
                <Input placeholder="Enter access code or paste QR token" value={manualCode} onChange={(event) => setManualCode(event.target.value)} className="!h-8 !rounded-[5px] !text-[10px]" />
              </Field>
              <Button type="submit" className="mt-1.5 h-8 w-full !rounded-[5px] !bg-[#a51db1] !text-[10px] font-semibold !text-white" disabled={verifying || !manualCode.trim()}>
                <CheckCircle2 size={13} /> {verifying ? "Verifying..." : "Verify customer QR"}
              </Button>
            </form>
          </div>
          {message && <p className="mt-2 text-[10px] text-amber-700">{message}</p>}
        </Card>

        <Card className="relative min-w-0 overflow-hidden rounded-[5px] border border-[#efdaf4] bg-[linear-gradient(145deg,#fdf7ff,#fbf1fc)] p-3 shadow-[0_3px_12px_rgba(120,70,140,0.05)]">
          {!scan ? (
            <div className="relative z-10 flex min-h-[290px] flex-col items-center justify-center px-4 text-center">
              <div className="relative mb-3 grid h-[76px] w-[76px] place-items-center rounded-[5px] bg-[#f0dcfb] text-[#a21caf]"><Users size={34} /><span className="absolute -right-4 -top-3 text-xl text-[#ef48ae]">✦</span></div>
              <h2 className="text-sm font-bold text-[#351348]">Waiting for customer</h2>
              <p className="mt-1.5 max-w-[260px] text-[10px] leading-relaxed text-[#806b8a]">Scan the QR code to view the customer's details and eligible loyalty offers.</p>
              <span className="mt-3 inline-flex items-center gap-1.5 rounded-[5px] bg-[#f5e2fb] px-3 py-1.5 text-[9px] font-semibold text-[#9b65a8]"><Activity size={12} /> Customer details will appear here</span>
            </div>
          ) : (
            <div className="relative z-10 space-y-3">
              <div className="flex items-center justify-between"><h2 className="text-sm font-bold">Customer details</h2><span className="rounded-[5px] bg-emerald-50 px-2 py-1 text-[10px] font-semibold text-emerald-700">Verified</span></div>
              <div className="flex items-center gap-3 rounded-[5px] border border-[#f0e1f3] bg-white/80 p-3">
                <div className="grid h-11 w-11 shrink-0 place-items-center rounded-[5px] bg-[#f2dcf8] text-lg font-extrabold text-[#78358d]">{scan.customer.name.slice(0, 1).toUpperCase()}</div>
                <div className="min-w-0"><p className="truncate text-sm font-bold">{scan.customer.name}</p><p className="text-xs text-[#927d99]">{scan.customer.mobile}</p></div>
              </div>
              {scan.offers.length === 0 ? <EmptyState title="No eligible offers" body="This customer currently has no eligible offers at your shop." /> : <>
                <Field label="Select customer offer"><Select value={selected?.id ?? ""} onChange={(event) => { setOfferId(event.target.value); setAmount(""); }}>{scan.offers.map((offer) => <option key={offer.id} value={offer.id}>{offer.title}</option>)}</Select></Field>
                {selected && <div className="rounded-[5px] border border-[#eadcf1] bg-white p-3">
                  <div className="flex items-start justify-between gap-3"><div><p className="text-[9px] font-semibold uppercase tracking-wide text-[#a17baa]">Selected offer</p><h3 className="mt-1 text-sm font-bold text-[#482451]">{selected.title}</h3></div><Gift className="shrink-0 text-[#ad5db9]" size={20} /></div>
                  <div className="mt-3 flex items-end justify-between"><div><p className="text-xl font-extrabold text-[#913fa5]">{selected.current}/{selected.required}</p><p className="text-[10px] text-[#927d99]">{selected.rewardType === "spend" ? "Spend progress" : "Purchases recorded"}{selected.cycle ? ` · Cycle ${selected.cycle}` : ""}</p></div><p className="text-xs font-semibold text-[#8d4a9e]">{selected.remaining} remaining</p></div>
                  <div className="mt-2 h-2 overflow-hidden rounded-[5px] bg-[#f1e7f5]"><div className="h-full bg-[#bd40c2] transition-all" style={{ width: `${progress}%` }} /></div>
                  <div className="mt-3 flex flex-wrap gap-1.5">{Array.from({ length: Math.min(selected.required, 12) }).map((_, index) => <span key={index} className={`grid h-6 w-6 place-items-center rounded-[5px] text-[10px] font-bold ${index < selected.current ? "bg-[#a64eb7] text-white" : "border border-[#e9d9ef] bg-[#fbf7fd] text-[#b8a7c0]"}`}>{index < selected.current ? "✓" : index + 1}</span>)}</div>
                  {selected.rewardAvailable ? <div className="mt-3 rounded-[5px] border border-emerald-200 bg-emerald-50 p-2.5"><div className="flex items-center gap-2 text-xs font-bold text-emerald-800"><Gift size={16} /> Reward is ready!</div><p className="mt-1 text-[10px] text-emerald-700">{selected.rewardDescription || "Reward details are hidden for staff."}</p></div> : <div className="mt-3 rounded-[5px] bg-[#faf5fc] p-2.5"><p className="text-xs font-semibold text-[#754483]">Reward to unlock</p><p className="mt-1 text-[10px] text-[#927d99]">{selected.rewardDescription || "Reward details are hidden for staff."}</p></div>}
                  {purchaseAmountRequired && <div className="mt-3"><Field label={`Purchase amount${minimumPurchaseAmount > 0 ? ` (minimum ₹${minimumPurchaseAmount})` : ""}`}><Input type="number" min={minimumPurchaseAmount > 0 ? minimumPurchaseAmount : "0.01"} step="0.01" value={amount} onChange={(event) => setAmount(event.target.value)} onWheel={(event) => event.currentTarget.blur()} placeholder="Enter purchase amount" /></Field></div>}
                  {selected.cardStatus === "completed" && <p className="mt-3 rounded-[5px] bg-slate-50 p-2 text-center text-[10px] text-slate-600">This offer is complete and cannot receive more purchases.</p>}
                  {!scan.settings.allowRewardRedemption && <p className="mt-2 text-center text-[10px] text-[#927d99]">Reward redemption is disabled in this shop's settings.</p>}
                  <div className="mt-3 grid gap-2 sm:grid-cols-2"><Button className="h-8 !rounded-[5px] !bg-[#a51db1] !text-[10px] !text-white" disabled={processing || selected.rewardAvailable || selected.cardStatus === "completed" || (purchaseAmountRequired && !purchaseAmountValid)} onClick={award}>{processing ? "Processing..." : scan.settings.requirePurchaseConfirmation ? "Confirm purchase" : "Record purchase"}</Button><Button className="h-8 !rounded-[5px] !text-[10px]" variant="secondary" disabled={processing || !selected.rewardAvailable || !scan.settings.allowRewardRedemption} onClick={redeem}><Gift size={14} /> {processing ? "Processing..." : "Redeem reward"}</Button></div>
                  <p className="mt-3 text-center text-[9px] leading-4 text-[#9b8aa2]">Only confirm a purchase after the customer has actually paid. Redeem the reward only after giving the free item.</p>
                </div>}
              </>}
            </div>
          )}
        </Card>
      </section>
    </div>
  );
}
