"use client";
import QRCode from "qrcode";
import { useEffect, useRef } from "react";

/** QR for the spray link, drawn client-side so nothing leaves the page. */
export function Qr({ value, size = 220 }: { value: string; size?: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    if (ref.current) QRCode.toCanvas(ref.current, value, { width: size, margin: 1, color: { dark: "#0b3d2e", light: "#ffffff" } });
  }, [value, size]);
  return <canvas ref={ref} className="rounded-xl bg-white" width={size} height={size} />;
}
