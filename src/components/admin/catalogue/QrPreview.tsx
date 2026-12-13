"use client";

import QRCode from "qrcode";
import { useEffect, useState } from "react";

const cache = new Map<string, string>();

// The same QR the PDF will get, as an inline SVG.
export default function QrPreview({ value, className }: { value: string; className?: string }) {
  const [, setReady] = useState(0);
  const svg = cache.get(value) ?? "";
  useEffect(() => {
    if (cache.has(value)) return;
    let live = true;
    QRCode.toString(value, { type: "svg", errorCorrectionLevel: "M", margin: 2 }).then((s) => {
      cache.set(value, s);
      if (live) setReady((n) => n + 1);
    });
    return () => {
      live = false;
    };
  }, [value]);
  return <span className={className} style={{ display: "block", lineHeight: 0 }} dangerouslySetInnerHTML={{ __html: svg.replace("<svg", '<svg width="100%" height="100%"') }} />;
}
