"use client";

import Image from "next/image";
import { useState } from "react";
import clsx from "clsx";
import { Box } from "lucide-react";

// Main product image with thumbnails. Images are contained, never cropped.
export default function ProductMedia({ images, name, has3d }: { images: string[]; name: string; has3d: boolean }) {
  const [active, setActive] = useState(0);
  if (!images.length) return <div className="studio card aspect-square" />;

  return (
    <div>
      <div className="card relative overflow-hidden p-2">
        <div className="studio relative aspect-square overflow-hidden rounded-[calc(var(--radius)-6px)]">
          {images.map((src, i) => (
            <Image
              key={src + i}
              src={src}
              alt={i === 0 ? name : `${name} view ${i + 1}`}
              fill
              priority={i === 0}
              sizes="(min-width: 1024px) 55vw, 100vw"
              className={clsx(
                "object-contain transition-all duration-700 ease-out-expo",
                i === active ? "scale-100 opacity-100" : "pointer-events-none scale-[0.97] opacity-0",
              )}
            />
          ))}
          {has3d && (
            <span className="glass absolute left-3 top-3 flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[0.65rem] font-semibold uppercase tracking-[0.14em] text-primary">
              <Box size={13} /> 3D available
            </span>
          )}
          <span className="glass absolute bottom-3 right-3 rounded-full px-3 py-1 text-xs tabular-nums text-fg/70">
            {active + 1} / {images.length}
          </span>
        </div>
      </div>
      {images.length > 1 && (
        <div className="no-scrollbar mt-3 flex gap-2 overflow-x-auto pb-1">
          {images.map((src, i) => (
            <button
              key={src + i}
              type="button"
              onClick={() => setActive(i)}
              className={clsx(
                "studio relative aspect-square w-20 shrink-0 overflow-hidden rounded-xl border-2 transition-all duration-300 sm:w-24",
                i === active ? "border-primary" : "border-transparent opacity-70 hover:opacity-100",
              )}
              aria-label={`Show image ${i + 1}`}
              aria-current={i === active}
            >
              <Image src={src} alt="" fill sizes="96px" className="object-contain" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
