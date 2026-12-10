"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import SplitHeading from "@/components/site/SplitHeading";
import { useScrollProgress } from "@/lib/use-scroll-progress";

type Item = { slug: string; name: string; tagline: string; coverImage: string | null; category: string | null };

// Desktop: the rail stays on screen (CSS sticky) and slides sideways as you scroll down; cards lean
// with the scroll speed. Touch/small screens: a normal swipeable row with snap. No scroll hijacking.
export default function HorizontalGallery({ title, items }: { title: string; items: Item[] }) {
  const section = useRef<HTMLElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const bar = useRef<HTMLDivElement>(null);
  const [height, setHeight] = useState<number | null>(null);
  const last = useRef({ x: 0, t: 0 });

  // Section height = sideways distance + one screen, so vertical scroll maps 1:1 to the rail.
  useEffect(() => {
    const mq = window.matchMedia("(min-width: 768px) and (prefers-reduced-motion: no-preference)");
    const measure = () => {
      const t = track.current;
      if (!mq.matches || !t) return setHeight(null);
      setHeight(t.scrollWidth - window.innerWidth + window.innerHeight);
    };
    measure();
    const ro = new ResizeObserver(measure);
    if (track.current) ro.observe(track.current);
    mq.addEventListener("change", measure);
    window.addEventListener("resize", measure);
    return () => {
      ro.disconnect();
      mq.removeEventListener("change", measure);
      window.removeEventListener("resize", measure);
    };
  }, []);

  useScrollProgress(section, (p) => {
    const t = track.current;
    if (!t || height === null) return;
    const x = -p * (t.scrollWidth - window.innerWidth);
    const now = performance.now();
    const v = (x - last.current.x) / Math.max(16, now - last.current.t);
    last.current = { x, t: now };
    t.style.transform = `translate3d(${x}px,0,0)`;
    t.style.setProperty("--skew", `${Math.max(-6, Math.min(6, v * 2.2))}deg`);
    if (bar.current) bar.current.style.transform = `scaleX(${p})`;
  });

  if (!items.length) return null;

  return (
    <section ref={section} className="relative" style={height ? { height } : undefined}>
      <div className={height ? "sticky top-0 flex h-[100svh] flex-col justify-center overflow-hidden" : "py-20"}>
        <div className="container-x flex items-end justify-between gap-4">
          <div>
            <p className="chip" data-reveal>
              {String(items.length).padStart(2, "0")} pieces
            </p>
            <SplitHeading text={title} className="font-display text-h1 mt-5" />
          </div>
          <div className="hidden items-center gap-6 md:flex">
            <div className="h-px w-40 overflow-hidden bg-line">
              <div ref={bar} className="h-full origin-left bg-primary" style={{ transform: "scaleX(0)" }} />
            </div>
            <Link href="/products" className="btn-ghost">
              View all <span aria-hidden>→</span>
            </Link>
          </div>
        </div>
        <div className={height ? "mt-12" : "no-scrollbar mt-10 overflow-x-auto"}>
          <div
            ref={track}
            className={`flex w-max gap-5 px-[clamp(1rem,4vw,3.5rem)] pb-2 will-change-transform ${height ? "" : "snap-x snap-mandatory"}`}
          >
            {items.map((item, i) => (
              <Link
                key={item.slug}
                href={`/products/${item.slug}`}
                className="group relative w-[72vw] shrink-0 snap-start sm:w-[44vw] md:w-[30vw] lg:w-[24vw] xl:w-[21vw]"
                data-cursor="View"
                style={{ transform: "skewX(var(--skew, 0deg))", transition: "transform .5s var(--ease-out-expo)" }}
              >
                <div className={`relative aspect-[3/4] overflow-hidden bg-surface ${i % 2 ? "rounded-[var(--radius)]" : "arch"}`}>
                  {item.coverImage && (
                    <Image
                      src={item.coverImage}
                      alt={item.name}
                      fill
                      sizes="(min-width: 1024px) 24vw, 72vw"
                      className="scale-110 object-cover transition-transform duration-[1.4s] ease-out-expo group-hover:scale-100"
                    />
                  )}
                  <span className="absolute bottom-4 left-5 font-display text-6xl leading-none text-white/30">{String(i + 1).padStart(2, "0")}</span>
                </div>
                <div className="mt-4 flex items-baseline justify-between gap-3">
                  <h3 className="font-display text-2xl transition-colors group-hover:text-primary">{item.name}</h3>
                  <span className="shrink-0 text-[0.65rem] uppercase tracking-widest text-muted">{item.category}</span>
                </div>
                <p className="mt-1 text-sm text-muted">{item.tagline}</p>
              </Link>
            ))}
            <Link
              href="/products"
              className="group flex aspect-[3/4] w-[60vw] shrink-0 snap-start flex-col items-center justify-center gap-4 rounded-[var(--radius)] border border-dashed border-line font-display text-3xl transition hover:border-primary hover:text-primary sm:w-[30vw] lg:w-[18vw]"
            >
              <span className="flex h-20 w-20 items-center justify-center rounded-full bg-primary text-bg transition-transform duration-500 group-hover:scale-110">→</span>
              All products
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
