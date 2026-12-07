"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import clsx from "clsx";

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
      <div className="grid grid-cols-2 gap-4 md:grid-cols-12">
        {images.map((src, i) => (
          <button
            key={src + i}
            type="button"
            onClick={() => setOpen(i)}
            className={clsx(
              "group relative overflow-hidden rounded-[var(--radius)] bg-surface",
              i % 4 === 0 ? "col-span-2 aspect-[16/10] md:col-span-8" : i % 4 === 1 ? "aspect-[4/5] md:col-span-4" : "aspect-[4/3] md:col-span-6",
            )}
            data-reveal="scale"
            style={{ "--d": `${(i % 2) * 100}ms` } as React.CSSProperties}
            aria-label={`Open image ${i + 1} of ${name}`}
          >
            <Image
              src={src}
              alt={`${name} — view ${i + 1}`}
              fill
              sizes="(min-width: 768px) 60vw, 100vw"
              className="object-cover transition-transform duration-[1.4s] ease-out-expo group-hover:scale-105"
            />
          </button>
        ))}
      </div>

      {open !== null && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/90 p-4 backdrop-blur" role="dialog" aria-modal="true" onClick={() => setOpen(null)}>
          <div className="relative h-[80svh] w-full max-w-6xl" onClick={(e) => e.stopPropagation()}>
            <Image src={images[open]} alt={`${name} — view ${open + 1}`} fill sizes="100vw" className="object-contain" />
          </div>
          <button type="button" className="btn-ghost absolute right-5 top-5 text-white" onClick={() => setOpen(null)} autoFocus>
            Close ✕
          </button>
          <button
            type="button"
            className="absolute left-3 top-1/2 h-12 w-12 -translate-y-1/2 rounded-full border border-white/30 text-white"
            onClick={(e) => {
              e.stopPropagation();
              setOpen((open - 1 + images.length) % images.length);
            }}
            aria-label="Previous image"
          >
            ←
          </button>
          <button
            type="button"
            className="absolute right-3 top-1/2 h-12 w-12 -translate-y-1/2 rounded-full border border-white/30 text-white"
            onClick={(e) => {
              e.stopPropagation();
              setOpen((open + 1) % images.length);
            }}
            aria-label="Next image"
          >
            →
          </button>
          <p className="absolute bottom-5 text-sm text-white/60">
            {open + 1} / {images.length}
          </p>
        </div>
      )}
    </>
  );
}
