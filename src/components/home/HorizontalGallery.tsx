"use client";

import Image from "next/image";
import Link from "next/link";
import { useRef } from "react";

type Item = { slug: string; name: string; tagline: string; coverImage: string | null; category: string | null };

// Native horizontal scroll with snap (swipe on touch, arrows on desktop). No scroll hijacking.
export default function HorizontalGallery({ title, items }: { title: string; items: Item[] }) {
  const track = useRef<HTMLDivElement>(null);
  const scrollBy = (dir: 1 | -1) => track.current?.scrollBy({ left: dir * track.current.clientWidth * 0.8, behavior: "smooth" });

  if (!items.length) return null;

  return (
    <section className="relative overflow-hidden py-20 md:py-28">
      <div className="container-x flex items-end justify-between gap-4">
        <h2 className="font-display text-h1" data-reveal>
          {title}
        </h2>
        <div className="hidden items-center gap-2 md:flex">
          <button type="button" onClick={() => scrollBy(-1)} aria-label="Previous" className="flex h-11 w-11 items-center justify-center rounded-full border border-line transition hover:border-primary hover:text-primary">
            ←
          </button>
          <button type="button" onClick={() => scrollBy(1)} aria-label="Next" className="flex h-11 w-11 items-center justify-center rounded-full border border-line transition hover:border-primary hover:text-primary">
            →
          </button>
          <Link href="/products" className="btn-ghost ml-2">
            View all <span aria-hidden>→</span>
          </Link>
        </div>
      </div>
      <div
        ref={track}
        className="no-scrollbar mt-10 flex snap-x snap-mandatory gap-5 overflow-x-auto scroll-smooth px-[clamp(1rem,4vw,3.5rem)] pb-2"
      >
        {items.map((item, i) => (
          <Link
            key={item.slug}
            href={`/products/${item.slug}`}
            className="group relative w-[78vw] shrink-0 snap-start sm:w-[46vw] lg:w-[26vw] xl:w-[22vw]"
          >
            <div className="relative aspect-[3/4] overflow-hidden rounded-[var(--radius)] bg-surface">
              {item.coverImage && (
                <Image
                  src={item.coverImage}
                  alt={item.name}
                  fill
                  sizes="(min-width: 1024px) 26vw, 78vw"
                  className="object-cover transition-transform duration-[1.4s] ease-out-expo group-hover:scale-105"
                />
              )}
              <span className="absolute left-5 top-5 font-display text-5xl text-black/15">{String(i + 1).padStart(2, "0")}</span>
            </div>
            <div className="mt-4 flex items-baseline justify-between gap-3">
              <h3 className="font-display text-2xl">{item.name}</h3>
              <span className="text-xs uppercase tracking-widest text-muted">{item.category}</span>
            </div>
            <p className="mt-1 text-sm text-muted">{item.tagline}</p>
          </Link>
        ))}
        <Link
          href="/products"
          className="flex w-[60vw] shrink-0 snap-start items-center justify-center rounded-[var(--radius)] border border-line font-display text-3xl transition hover:border-primary hover:text-primary sm:w-[30vw] lg:w-[18vw]"
        >
          All products →
        </Link>
      </div>
    </section>
  );
}
