
import { useEffect, useRef, useState } from "react";
import { Html5QrcodeScanner } from "html5-qrcode";
import { Camera, CheckCircle2, X, RefreshCw, Store } from "lucide-react";

interface CustomerQRScannerProps {
  isOpen: boolean;
  onClose: () => void;
  onScan: (value: string) => void;
}

export function CustomerQRScanner({
  isOpen,
  onClose,
  onScan,
}: CustomerQRScannerProps) {
  const scannerRef = useRef<Html5QrcodeScanner | null>(null);
  const [scanResult, setScanResult] = useState("");
  const [shopCode, setShopCode] = useState("");
  const [scannerKey, setScannerKey] = useState(0);

  useEffect(() => {
    if (!isOpen || scanResult) return;

    const scanner = new Html5QrcodeScanner(
      "customer-qr-reader",
      {
        fps: 10,
        qrbox: {
          width: Math.min(250, Math.max(160, window.innerWidth - 112)),
          height: Math.min(250, Math.max(160, window.innerWidth - 112)),
        },
        aspectRatio: 1,
      },
      false
    );

    scannerRef.current = scanner;

    scanner.render(
      (decodedText) => {
        setScanResult(decodedText);
        onScan(decodedText);
        scanner.pause(true);
      },
      () => {
        // Ignore unsuccessful frame reads.
      }
    );

    return () => {
      scanner.clear().catch(() => {
        // Scanner may already be stopped.
      });
      scannerRef.current = null;
    };
  }, [isOpen, scanResult, scannerKey, onScan]);

  if (!isOpen) return null;

  function scanAgain() {
    setScanResult("");
    setScannerKey((previous) => previous + 1);
  }

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-[#24152d]/65 p-4 backdrop-blur-sm">
      <div className="w-full max-w-[460px] overflow-hidden rounded-[28px] border border-[#f1e1f2] bg-white shadow-2xl">

        {/* HEADER */}
        <div className="flex items-center justify-between border-b border-[#f2e7f3] px-6 py-5">
          <div>
            <h2 className="text-xl font-bold text-[#32183f]">
              Scan Shop QR
            </h2>
            <p className="mt-1 text-sm text-[#827187]">
              Scan the QR code displayed at the shop.
            </p>
          </div>

          <button
            onClick={onClose}
            className="flex h-10 w-10 items-center justify-center rounded-full bg-[#f9effa] text-[#78358d] transition hover:bg-[#f1def4]"
            aria-label="Close scanner"
          >
            <X size={20} />
          </button>
        </div>

        {/* SCANNER */}
        <div className="p-6">
          {!scanResult ? (
            <>
              <div className="mb-4 flex items-center justify-center gap-2 text-sm font-semibold text-[#8735a5]">
                <Camera size={18} />
                Camera scanner
              </div>

              <div
                id="customer-qr-reader"
                className="overflow-hidden rounded-2xl border border-[#ead8ed] bg-[#fffaff] p-2"
              />

              <p className="mt-4 text-center text-xs leading-5 text-[#887b8d]">
                Allow camera access when prompted. Position the shop's
                QR code inside the scanning area.
              </p>
              <div className="mt-5 border-t border-[#f2e7f3] pt-5">
                <label htmlFor="shop-code" className="mb-2 block text-left text-sm font-semibold text-[#51245f]">Enter shop code</label>
                <input
                  id="shop-code"
                  value={shopCode}
                  onChange={(event) => setShopCode(event.target.value.toUpperCase())}
                  maxLength={10}
                  placeholder="10-character shop code"
                  className="w-full rounded-xl border border-[#ead8ed] bg-white px-4 py-3 font-mono uppercase tracking-widest outline-none focus:border-[#a044b0] focus:ring-2 focus:ring-[#f1def4]"
                />
                <button
                  type="button"
                  disabled={shopCode.trim().length !== 10}
                  onClick={() => onScan(shopCode.trim())}
                  className="mt-3 inline-flex w-full items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#c04db5] to-[#9139b2] py-3 font-bold text-white disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <Store size={17} /> Open shop
                </button>
              </div>
            </>
          ) : (
            <div className="py-8 text-center">
              <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-[#f0e8fb] text-[#8735a5]">
                <CheckCircle2 size={34} />
              </div>

              <h3 className="mt-4 text-xl font-bold text-[#32183f]">
                QR Code Scanned!
              </h3>

              <p className="mt-2 text-sm text-[#827187]">
                The QR code was successfully detected.
              </p>

              <div className="mt-5 break-all rounded-xl bg-[#faf4fb] p-4 text-left text-xs text-[#65566d]">
                {scanResult}
              </div>

              <button
                onClick={scanAgain}
                className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#c04db5] to-[#9139b2] py-3 font-bold text-white transition hover:-translate-y-0.5"
              >
                <RefreshCw size={17} />
                Scan Again
              </button>
            </div>
          )}
        </div>

        {/* FOOTER */}
        <div className="border-t border-[#f2e7f3] px-6 py-4">
          <button
            onClick={onClose}
            className="w-full rounded-full border border-[#e8d5eb] py-3 font-semibold text-[#78358d] transition hover:bg-[#fbf4fc]"
          >
            Close Scanner
          </button>
        </div>
      </div>
    </div>
  );
}
