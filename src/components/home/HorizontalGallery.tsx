"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

type Item = { slug: string; name: string; tagline: string; coverImage: string | null; category: string | null };

// Desktop: the section pins and the track scrolls sideways. Mobile: native swipe with snap.
export default function HorizontalGallery({ title, items }: { title: string; items: Item[] }) {
  const section = useRef<HTMLElement>(null);
  const track = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const mm = gsap.matchMedia();
    mm.add("(min-width: 1024px) and (prefers-reduced-motion: no-preference)", () => {
      const el = track.current!;
      const distance = () => el.scrollWidth - window.innerWidth;
      gsap.to(el, {
        x: () => -distance(),
        ease: "none",
        scrollTrigger: {
          trigger: section.current,
          start: "top top",
          end: () => `+=${distance()}`,
          pin: true,
          scrub: 0.8,
          invalidateOnRefresh: true,
        },
      });
    });
    return () => mm.revert();
  }, []);

  if (!items.length) return null;

  return (
    <section ref={section} className="relative overflow-hidden py-24 lg:flex lg:h-[100svh] lg:flex-col lg:justify-center lg:py-0">
      <div className="container-x flex items-end justify-between">
        <h2 className="font-display text-h1" data-reveal>
          {title}
        </h2>
        <Link href="/products" className="btn-ghost hidden md:inline-flex">
          View all <span aria-hidden>→</span>
        </Link>
      </div>
      <div
        ref={track}
        className="no-scrollbar mt-12 flex snap-x snap-mandatory gap-5 overflow-x-auto px-[clamp(1rem,4vw,3.5rem)] lg:w-max lg:overflow-visible"
      >
        {items.map((item, i) => (
          <Link
            key={item.slug}
            href={`/products/${item.slug}`}
            className="group relative w-[78vw] shrink-0 snap-start sm:w-[46vw] lg:w-[30vw]"
          >
            <div className="relative aspect-[3/4] overflow-hidden rounded-[var(--radius)] bg-surface">
              {item.coverImage && (
                <Image
                  src={item.coverImage}
                  alt={item.name}
                  fill
                  sizes="(min-width: 1024px) 30vw, 78vw"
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
          className="flex w-[60vw] shrink-0 snap-start items-center justify-center rounded-[var(--radius)] border border-line font-display text-3xl transition hover:border-primary hover:text-primary sm:w-[30vw] lg:w-[22vw]"
        >
          All products →
        </Link>
      </div>
    </section>
  );
}
