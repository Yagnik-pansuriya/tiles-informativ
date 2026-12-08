"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import { ArrowLeft, ArrowRight, Maximize2, X } from "lucide-react";

export default function Gallery({ images, name }: { images: string[]; name: string }) {
  const [open, setOpen] = useState<number | null>(null);

  useEffect(() => {
    if (open === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(null);
      if (e.key === "ArrowRight") setOpen((i) => (i === null ? i : (i + 1) % images.length));
      if (e.key === "ArrowLeft") setOpen((i) => (i === null ? i : (i - 1 + images.length) % images.length));
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, images.length]);

  if (!images.length) return null;

  return (
    <>
      <div className="grid gap-3 sm:grid-cols-2 md:gap-5">
        {images.map((src, i) => (
          <button
            key={src + i}
            type="button"
            onClick={() => setOpen(i)}
            className="card group relative aspect-[4/3] overflow-hidden"
            data-reveal="scale"
            style={{ "--d": `${(i % 2) * 100}ms` } as React.CSSProperties}
            aria-label={`Open image ${i + 1} of ${name}`}
          >
            <Image
              src={src}
              alt={`${name}, view ${i + 1}`}
              fill
              sizes="(min-width: 640px) 50vw, 100vw"
              className="studio object-contain transition-transform duration-[1.4s] ease-out-expo group-hover:scale-[1.04]"
            />
            <span className="glass absolute bottom-3 right-3 grid h-10 w-10 place-items-center rounded-full opacity-0 transition-opacity duration-300 group-hover:opacity-100">
              <Maximize2 size={16} />
            </span>
          </button>
        ))}
      </div>

      {open !== null && (
        <div
          className="fixed inset-0 z-[70] flex items-center justify-center bg-bg/90 p-4 backdrop-blur-xl"
          role="dialog"
          aria-modal="true"
          onClick={() => setOpen(null)}
          style={{ animation: "page-in .5s var(--ease-out-expo)" }}
        >
          <div className="card relative h-[78svh] w-full max-w-6xl overflow-hidden" onClick={(e) => e.stopPropagation()}>
            <Image src={images[open]} alt={`${name}, view ${open + 1}`} fill sizes="100vw" className="studio object-contain" />
          </div>
          <button type="button" className="btn-ghost absolute right-4 top-4 min-h-11!" onClick={() => setOpen(null)} autoFocus>
            <X size={16} /> Close
          </button>
          <button
            type="button"
            className="absolute left-3 top-1/2 grid h-12 w-12 -translate-y-1/2 place-items-center rounded-full border border-line bg-surface shadow-soft md:left-6"
            onClick={(e) => {
              e.stopPropagation();
              setOpen((open - 1 + images.length) % images.length);
            }}
            aria-label="Previous image"
          >
            <ArrowLeft size={18} />
          </button>
          <button
            type="button"
            className="absolute right-3 top-1/2 grid h-12 w-12 -translate-y-1/2 place-items-center rounded-full border border-line bg-surface shadow-soft md:right-6"
            onClick={(e) => {
              e.stopPropagation();
              setOpen((open + 1) % images.length);
            }}
            aria-label="Next image"
          >
            <ArrowRight size={18} />
          </button>
          <p className="absolute bottom-5 text-sm tabular-nums text-muted">
            {open + 1} / {images.length}
          </p>
        </div>
      )}
    </>
  );
}
