import { useEffect, useState } from "react";
import QRCode from "qrcode";

export function QRCodeImage({
  value,
  size = 220,
  alt = "QR code",
  className = "",
  onGenerated,
}: {
  value: string;
  size?: number;
  alt?: string;
  className?: string;
  onGenerated?: (dataUrl: string) => void;
}) {
  const [image, setImage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    setImage("");
    setError("");

    QRCode.toDataURL(value, {
      width: size,
      margin: 1,
      errorCorrectionLevel: "M",
      color: { dark: "#32183f", light: "#ffffff" },
    })
      .then((dataUrl) => {
        if (active) {
          setImage(dataUrl);
          onGenerated?.(dataUrl);
        }
      })
      .catch(() => {
        if (active) setError("QR code could not be generated.");
      });

    return () => {
      active = false;
    };
  }, [onGenerated, size, value]);

  if (error) return <p className="text-sm text-red-600">{error}</p>;
  if (!image) {
    return <div className={`animate-pulse rounded-xl bg-purple-100 ${className}`} style={{ width: size, height: size }} />;
  }

  return <img src={image} width={size} height={size} alt={alt} className={className} />;
}
