
import { useEffect, useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Html5Qrcode } from "html5-qrcode";
import {
  Gift,
  QrCode,
  Users,
} from "lucide-react";
import { toast } from "sonner";

import { api, apiError } from "../../services/api";
import {
  Button,
  Card,
  EmptyState,
  Field,
  Input,
  PageHeader,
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
  rewardDescription: string;
};

type ScanData = {
  scanTicket: string;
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

  const scannerRef = useRef<Html5Qrcode | null>(null);
  const queryClient = useQueryClient();

  const selected =
    scan?.offers.find((item) => item.id === offerId) ??
    scan?.offers[0];
  const scannerEnabled = !scan;

  useEffect(() => {
    if (!scannerEnabled) return;

    const element = document.getElementById("qr-reader");

    if (!element) return;

    const scanner = new Html5Qrcode("qr-reader");
    scannerRef.current = scanner;

    let active = true;
    let started = false;
    let handled = false;

    async function startScanner() {
      try {
        // Prefer the laptop's default camera.
        // This works with built-in and external webcams.
        await scanner.start(
          { facingMode: "user" },
          {
            fps: 10,
            qrbox: {
              width: Math.min(220, Math.max(160, window.innerWidth - 120)),
              height: Math.min(220, Math.max(160, window.innerWidth - 120)),
            },
          },
          (decodedText) => {
            if (!active || handled) return;

            handled = true;

            void verify(decodedText);

            if (started) {
              scanner.stop().catch(() => undefined);
              started = false;
            }
          },
          () => undefined
        );

        started = true;

        if (!active) {
          await scanner.stop().catch(() => undefined);
          started = false;
        }
      } catch {
        if (active) {
          setMessage(
            "Camera unavailable. Enter the customer's 10-character code below or paste the QR token."
          );
        }
      }
    }

    void startScanner();

    return () => {
      active = false;

      if (started) {
        scanner.stop().catch(() => undefined);
      }

      try {
        scanner.clear();
      } catch {
        // Ignore scanner cleanup errors.
      }
    };
  }, [scannerEnabled]);

  async function verify(value: string) {
    const entered = value.trim();
    if (!entered) {
      toast.error("Please scan or enter a customer code.");
      return;
    }

    try {
      setVerifying(true);
      setMessage("");

      const res = await api.post("/qr/verify", /^[2-9A-HJ-NP-Z]{10}$/i.test(entered)
        ? { accessCode: entered.toUpperCase() }
        : { token: entered });

      setScan(res.data.data);
      setOfferId(res.data.data.offers[0]?.id ?? "");
      setAmount("");
      setManualCode("");

      toast.success("Customer QR verified successfully.");
    } catch (error) {
      toast.error(apiError(error));
    } finally {
      setVerifying(false);
    }
  }

  async function award() {
    if (!scan || !selected) return;

    if (
      !window.confirm(
        `Confirm purchase for ${selected.title}? This will update the customer's loyalty progress.`
      )
    ) {
      return;
    }

    try {
      setProcessing(true);

      const res = await api.post(
        "/loyalty/award-stamp",
        {
          scanTicket: scan.scanTicket,
          offerId: selected.id,
          confirmed: true,
          purchaseAmount: amount
            ? Number(amount)
            : undefined,
        },
        {
          headers: {
            "Idempotency-Key": crypto.randomUUID(),
          },
        }
      );

      const card = res.data.data.card;

      toast.success("Purchase recorded successfully!");

      setScan({
        ...scan,
        offers: scan.offers.map((item) =>
          item.id === selected.id
            ? {
                ...item,
                current: card.current,
                remaining: card.remaining,
                rewardAvailable: card.rewardAvailable,
                rewardId: card.rewardId,
              }
            : item
        ),
      });

      setAmount("");

      queryClient.invalidateQueries({
        queryKey: ["shop-dashboard"],
      });
    } catch (error) {
      toast.error(apiError(error));
    } finally {
      setProcessing(false);
    }
  }

  async function redeem() {
    if (!scan || !selected?.rewardId) return;

    if (
      !window.confirm(
        `Confirm that the customer received ${selected.rewardDescription}?`
      )
    ) {
      return;
    }

    try {
      setProcessing(true);

      await api.post(
        "/loyalty/redeem-reward",
        {
          scanTicket: scan.scanTicket,
          rewardId: selected.rewardId,
          confirmed: true,
        },
        {
          headers: {
            "Idempotency-Key": crypto.randomUUID(),
          },
        }
      );

      toast.success("Free reward redeemed successfully!");

      setScan({
        ...scan,
        offers: scan.offers.map((item) =>
          item.id === selected.id
            ? {
                ...item,
                rewardAvailable: false,
                rewardId: null,
                current: 0,
              }
            : item
        ),
      });

      queryClient.invalidateQueries({
        queryKey: ["shop-dashboard"],
      });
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

  const progress = selected
    ? Math.min(
        100,
        (selected.current / Math.max(1, selected.required)) * 100
      )
    : 0;

  return (
    <div className="space-y-6 text-[#392044]">
      {/* Heading */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <div className="mb-2 inline-flex items-center gap-2 rounded-full bg-[#f7eafa] px-3 py-1.5 text-xs font-bold uppercase tracking-wide text-[#a04db3]">
            <QrCode size={14} />
            Shop owner workspace
          </div>

          <PageHeader
            title="Scan Customer QR"
            subtitle="Verify customer purchases, update loyalty progress and redeem rewards."
          />
        </div>

        {scan && (
          <Button variant="secondary" onClick={resetScan}>
            New scan
          </Button>
        )}
      </div>

      {/* Workflow steps */}
      <div className="grid gap-3 sm:grid-cols-3">
        {[
          {
            number: "01",
            title: "Scan QR",
            description: "Identify the customer",
          },
          {
            number: "02",
            title: "Record purchase",
            description: "Update loyalty progress",
          },
          {
            number: "03",
            title: "Redeem reward",
            description: "Give the free item",
          },
        ].map((step) => (
          <div
            key={step.number}
            className="flex items-center gap-3 rounded-2xl border border-[#f0e1f3] bg-white p-4 shadow-sm"
          >
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#eac8f5] to-[#f8dced] text-sm font-extrabold text-[#923fa6]">
              {step.number}
            </span>

            <div>
              <p className="text-sm font-bold">{step.title}</p>
              <p className="mt-0.5 text-xs text-[#927d99]">
                {step.description}
              </p>
            </div>
          </div>
        ))}
      </div>

      {/* Scanner and customer */}
      <div className="grid items-start gap-5 xl:grid-cols-[1.05fr_0.95fr]">
        {/* Scanner card */}
        <Card>
          <div className="mb-5 flex items-center justify-between">
            <div>
              <h2 className="text-lg font-bold text-[#392044]">
                Scan customer code
              </h2>

              <p className="mt-1 text-sm text-[#927d99]">
                Ask the customer to display their offer QR.
              </p>
            </div>

            <span className="rounded-full bg-[#f1e8f8] px-3 py-1 text-xs font-semibold text-[#9146a5]">
              Live scanner
            </span>
          </div>

          <div className="relative overflow-hidden rounded-2xl border border-[#ead9f1] bg-gradient-to-br from-[#f8effc] to-[#fff7fb] p-4">
            <div className="mb-3 flex items-center justify-center gap-2 text-sm font-semibold text-[#8d4a9e]">
              <QrCode size={18} />
              Position QR code inside the scanner
            </div>

            <div
              id="qr-reader"
              className="min-h-[280px] overflow-hidden rounded-xl border border-white bg-white shadow-inner"
            />
          </div>

          <div className="mt-5 border-t border-[#eee2f3] pt-5">
            <Field label="Customer access code">
              <Input
                placeholder="Enter the 10-character code shown with the QR"
                value={manualCode}
                maxLength={10}
                onChange={(event) => setManualCode(event.target.value.toUpperCase())}
              />
            </Field>
            <Button className="mt-3 w-full !bg-gradient-to-r !from-purple-600 !to-fuchsia-600 !text-white font-semibold shadow-md shadow-purple-200 hover:!from-purple-700 hover:!to-fuchsia-700 transition-all" disabled={verifying || manualCode.trim().length !== 10} onClick={() => verify(manualCode)}>
              {verifying ? "Verifying..." : "Verify access code"}
            </Button>
          </div>

          {message && (
            <p className="mt-3 text-sm text-amber-700">
              {message}
            </p>
          )}
        </Card>

        {/* Customer card */}
        <Card>
          {!scan ? (
            <div className="flex min-h-[390px] flex-col items-center justify-center px-5 text-center">
              <div className="mb-4 flex h-20 w-20 items-center justify-center rounded-3xl bg-gradient-to-br from-[#f0d9f8] to-[#fce5f1] text-[#9849aa]">
                <Users size={34} />
              </div>

              <h2 className="text-lg font-bold">
                Waiting for customer
              </h2>

              <p className="mt-2 max-w-xs text-sm leading-6 text-[#927d99]">
                Scan the QR code to view the customer's details and eligible loyalty offers.
              </p>

              <span className="mt-5 rounded-full bg-[#faf3fc] px-4 py-2 text-xs font-semibold text-[#9b65a8]">
                Customer details will appear here
              </span>
            </div>
          ) : (
            <div className="space-y-5">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-bold">
                  Customer details
                </h2>

                <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
                  Verified
                </span>
              </div>

              <div className="flex items-center gap-4 rounded-2xl border border-[#f0e1f3] bg-gradient-to-r from-[#fbf3fd] to-[#fff7fa] p-4">
                <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-[#dcb4ec] to-[#f4d5e9] text-xl font-extrabold text-[#78358d]">
                  {scan.customer.name.slice(0, 1).toUpperCase()}
                </div>

                <div className="min-w-0">
                  <p className="text-lg font-bold">
                    {scan.customer.name}
                  </p>

                  <p className="mt-1 text-sm text-[#927d99]">
                    {scan.customer.mobile}
                  </p>
                </div>
              </div>

              {scan.offers.length === 0 ? (
                <EmptyState
                  title="No eligible offers"
                  body="This customer currently has no eligible offers at your shop."
                />
              ) : (
                <>
                  <Field label="Select customer offer">
                    <Select
                      value={selected?.id ?? ""}
                      onChange={(e) => setOfferId(e.target.value)}
                    >
                      {scan.offers.map((offer) => (
                        <option key={offer.id} value={offer.id}>
                          {offer.title}
                        </option>
                      ))}
                    </Select>
                  </Field>

                  {selected && (
                    <div className="rounded-2xl border border-[#eadcf1] bg-white p-4">
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <p className="text-xs font-semibold uppercase tracking-wide text-[#a17baa]">
                            Selected offer
                          </p>

                          <h3 className="mt-1 font-bold text-[#482451]">
                            {selected.title}
                          </h3>
                        </div>

                        <Gift
                          className="shrink-0 text-[#ad5db9]"
                          size={23}
                        />
                      </div>

                      <div className="mt-5 flex items-end justify-between">
                        <div>
                          <p className="text-2xl font-extrabold text-[#913fa5]">
                            {selected.current}/{selected.required}
                          </p>

                          <p className="text-xs text-[#927d99]">
                            Purchases recorded
                          </p>
                        </div>

                        <p className="text-sm font-semibold text-[#8d4a9e]">
                          {selected.remaining} remaining
                        </p>
                      </div>

                      <div className="mt-3 h-3 overflow-hidden rounded-full bg-[#f1e7f5]">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-[#a64eb7] to-[#e58fc5] transition-all"
                          style={{ width: `${progress}%` }}
                        />
                      </div>

                      <div className="mt-4 flex flex-wrap gap-2">
                        {Array.from({
                          length: Math.min(selected.required, 12),
                        }).map((_, index) => (
                          <span
                            key={index}
                            className={`flex h-8 w-8 items-center justify-center rounded-full text-xs font-bold ${
                              index < selected.current
                                ? "bg-[#a64eb7] text-white"
                                : "border border-[#e9d9ef] bg-[#fbf7fd] text-[#b8a7c0]"
                            }`}
                          >
                            {index < selected.current
                              ? "✓"
                              : index + 1}
                          </span>
                        ))}
                      </div>

                      {selected.rewardAvailable ? (
                        <div className="mt-5 rounded-xl border border-emerald-200 bg-emerald-50 p-4">
                          <div className="flex items-center gap-2 font-bold text-emerald-800">
                            <Gift size={19} />
                            Reward is ready!
                          </div>

                          <p className="mt-1 text-sm text-emerald-700">
                            {selected.rewardDescription}
                          </p>
                        </div>
                      ) : (
                        <div className="mt-5 rounded-xl bg-[#faf5fc] p-3">
                          <p className="text-sm font-semibold text-[#754483]">
                            Reward to unlock
                          </p>

                          <p className="mt-1 text-sm text-[#927d99]">
                            {selected.rewardDescription}
                          </p>
                        </div>
                      )}

                      {selected.rewardType === "spend" && (
                        <div className="mt-5">
                          <Field label="Purchase amount (₹)">
                            <Input
                              type="number"
                              min="0"
                              value={amount}
                              onChange={(e) =>
                                setAmount(e.target.value)
                              }
                              placeholder="Enter purchase amount"
                            />
                          </Field>
                        </div>
                      )}

                      <div className="mt-5 space-y-3">
                        <Button
                          className="w-full !bg-gradient-to-r !from-purple-600 !to-fuchsia-600 !text-white hover:!from-purple-700 hover:!to-fuchsia-700"
                          disabled={
                            processing || selected.rewardAvailable
                          }
                          onClick={award}
                        >
                          {processing
                            ? "Processing..."
                            : "Confirm purchase and add progress"}
                        </Button>

                        <Button
                          className="w-full"
                          variant="secondary"
                          disabled={
                            processing || !selected.rewardAvailable
                          }
                          onClick={redeem}
                        >
                          <Gift size={17} />

                          {processing
                            ? "Processing..."
                            : "Redeem free reward"}
                        </Button>
                      </div>

                      <p className="mt-4 text-center text-xs leading-5 text-[#9b8aa2]">
                        Only confirm a purchase after the customer has actually paid. Redeem the reward only after giving the free item.
                      </p>
                    </div>
                  )}
                </>
              )}
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
