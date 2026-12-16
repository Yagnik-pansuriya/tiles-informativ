"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import { layoutVars, type ImageLayout } from "@/lib/image-layout";

// Grid of certificate scans; clicking one opens it full size (arrows / Esc to navigate).
export default function CertificateWall({ images, layout }: { images: string[]; layout: ImageLayout }) {
  const [open, setOpen] = useState<number | null>(null);
  const count = images.length;

  useEffect(() => {
    if (open === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(null);
      if (e.key === "ArrowRight") setOpen((i) => (i === null ? i : (i + 1) % count));
      if (e.key === "ArrowLeft") setOpen((i) => (i === null ? i : (i - 1 + count) % count));
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, count]);

  if (!count) return null;
  const step = (d: number) => (e: React.MouseEvent) => {
    e.stopPropagation();
    setOpen((i) => (i === null ? i : (i + d + count) % count));
  };

  return (
    <>
      <ul className="rimg-grid rimg-w gap-3 md:gap-4" style={layoutVars(layout, "grid")}>
        {images.map((src, i) => (
          <li key={src + i} data-reveal="scale" style={{ "--d": `${(i % 5) * 80}ms` } as React.CSSProperties}>
            <button
              type="button"
              onClick={() => setOpen(i)}
              className="rimg-box group block w-full overflow-hidden rounded-[var(--radius)] border border-line bg-white p-3 transition-colors hover:border-primary"
              aria-label={`Open certificate ${i + 1}`}
            >
              <span className="relative block h-full w-full">
                <Image
                  src={src}
                  alt={`Certificate ${i + 1}`}
                  fill
                  sizes={`(min-width: 1024px) ${Math.ceil(100 / layout.desktop.columns)}vw, (min-width: 768px) ${Math.ceil(100 / layout.tablet.columns)}vw, ${Math.ceil(100 / layout.mobile.columns)}vw`}
                  className="rimg-media transition-transform duration-700 ease-out-expo group-hover:scale-[1.04]"
                />
              </span>
            </button>
          </li>
        ))}
      </ul>

      {open !== null && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/90 p-4 backdrop-blur" role="dialog" aria-modal="true" onClick={() => setOpen(null)}>
          <div className="relative h-[85svh] w-full max-w-4xl" onClick={(e) => e.stopPropagation()}>
            <Image src={images[open]} alt={`Certificate ${open + 1}`} fill sizes="100vw" className="object-contain" />
          </div>
          <button type="button" className="btn-ghost absolute right-5 top-5 text-white" onClick={() => setOpen(null)} autoFocus>
            Close ✕
          </button>
          {count > 1 && (
            <>
              <button type="button" className="absolute left-3 top-1/2 h-12 w-12 -translate-y-1/2 rounded-full border border-white/30 text-white" onClick={step(-1)} aria-label="Previous certificate">
                ←
              </button>
              <button type="button" className="absolute right-3 top-1/2 h-12 w-12 -translate-y-1/2 rounded-full border border-white/30 text-white" onClick={step(1)} aria-label="Next certificate">
                →
              </button>
            </>
          )}
          <p className="absolute bottom-5 text-sm text-white/60">
            {open + 1} / {count}
          </p>
        </div>
      )}
    </>
  );
}
