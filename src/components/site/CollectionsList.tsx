"use client";

import Image from "next/image";
import Link from "next/link";
import { useRef, useState } from "react";
import clsx from "clsx";
import type { PublicCategory } from "@/lib/types";

// Index-style list; on desktop the hovered collection's image floats after the cursor.
export default function CollectionsList({ categories }: { categories: PublicCategory[] }) {
  const preview = useRef<HTMLDivElement>(null);
  const [hovered, setHovered] = useState<number | null>(null);

  const onMove = (e: React.PointerEvent) => {
    if (e.pointerType !== "mouse" || !preview.current) return;
    preview.current.style.transform = `translate3d(${e.clientX}px, ${e.clientY}px, 0)`;
  };

  return (
    <div className="relative" onPointerMove={onMove} onPointerLeave={() => setHovered(null)}>
      <ul className="container-x">
        {categories.map((c, i) => (
          <li key={c.id} className="border-t border-line last:border-b" onPointerEnter={(e) => e.pointerType === "mouse" && setHovered(i)}>
            <Link href={`/collections/${c.slug}`} className="group relative grid items-center gap-5 py-8 md:grid-cols-12 md:py-12" data-reveal>
              <span className="font-display text-xl tabular-nums text-muted md:col-span-1">{String(i + 1).padStart(2, "0")}</span>
              <h2 className="font-display text-5xl transition-all duration-700 ease-out-expo group-hover:translate-x-4 group-hover:text-primary md:col-span-6 md:text-7xl">
                {c.name}
              </h2>
              <p className="text-sm leading-relaxed text-muted md:col-span-4">{c.description}</p>
              <span className="flex items-center gap-3 md:col-span-1 md:justify-end">
                <span className="text-xs text-muted">{String(c.productCount).padStart(2, "0")}</span>
                <span className="flex h-11 w-11 items-center justify-center rounded-full border border-line transition-all duration-500 group-hover:rotate-[-45deg] group-hover:border-primary group-hover:bg-primary group-hover:text-bg">
                  →
                </span>
              </span>
              {/* Inline image for touch screens */}
              {c.image && (
                <div className="relative aspect-[16/9] overflow-hidden rounded-[var(--radius)] md:hidden">
                  <Image src={c.image} alt={c.name} fill sizes="100vw" className="object-cover" />
                </div>
              )}
            </Link>
          </li>
        ))}
      </ul>

      {/* Floating preview (desktop, mouse only) */}
      <div ref={preview} className="pointer-events-none fixed left-0 top-0 z-30 hidden md:block" aria-hidden>
        <div
          className={clsx(
            "arch relative -ml-36 -mt-48 h-96 w-72 overflow-hidden shadow-2xl transition-[opacity,transform] duration-500 ease-out-expo",
            hovered === null ? "scale-75 opacity-0" : "scale-100 opacity-100",
          )}
        >
          {categories.map(
            (c, i) =>
              c.image && (
                <Image
                  key={c.id}
                  src={c.image}
                  alt=""
                  fill
                  sizes="288px"
                  className={clsx("object-cover transition-[opacity,transform] duration-700 ease-out-expo", hovered === i ? "scale-100 opacity-100" : "scale-110 opacity-0")}
                />
              ),
          )}
        </div>
      </div>
    </div>
  );
}
