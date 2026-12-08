"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { ArrowUpRight } from "lucide-react";
import RichText from "@/components/site/RichText";

gsap.registerPlugin(ScrollTrigger);

type Item = { slug: string; name: string; tagline: string; coverImage: string | null; category: string | null };

// Desktop: the section pins and the track scrolls sideways. Mobile: native swipe with snap.
export default function HorizontalGallery({ title, items }: { title: string; items: Item[] }) {
  const section = useRef<HTMLElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const bar = useRef<HTMLSpanElement>(null);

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
          onUpdate: (self) => bar.current && (bar.current.style.transform = `scaleX(${self.progress})`),
        },
      });
    });
    return () => mm.revert();
  }, []);

  if (!items.length) return null;

  return (
    <section ref={section} className="relative overflow-hidden py-20 lg:flex lg:h-svh lg:flex-col lg:justify-center lg:py-0">
      <div className="container-x flex items-end justify-between gap-6">
        <div>
          <p className="tag" data-reveal>
            {items.length} highlights
          </p>
          <h2 className="font-display text-h1 mt-5" data-reveal>
            <RichText text={title} />
          </h2>
        </div>
        <Link href="/products" className="btn-ghost hidden md:inline-flex">
          View all
          <span className="btn-icon">
            <ArrowUpRight size={16} />
          </span>
        </Link>
      </div>
      <div
        ref={track}
        className="no-scrollbar mt-10 flex snap-x snap-mandatory gap-4 overflow-x-auto px-[clamp(1rem,4vw,3.5rem)] pb-4 lg:mt-12 lg:w-max lg:gap-6 lg:overflow-visible"
      >
        {items.map((item, i) => (
          <Link key={item.slug} href={`/products/${item.slug}`} className="group relative w-[76vw] shrink-0 snap-start sm:w-[44vw] lg:w-[26vw]">
            <article className="card p-2 transition-all duration-700 ease-out-expo group-hover:-translate-y-1.5 group-hover:shadow-lift">
              <div className="studio relative aspect-square overflow-hidden rounded-[calc(var(--radius)-6px)]">
                {item.coverImage && (
                  <Image
                    src={item.coverImage}
                    alt={item.name}
                    fill
                    sizes="(min-width: 1024px) 26vw, 76vw"
                    className="object-contain transition-transform duration-[1.4s] ease-out-expo group-hover:scale-[1.05]"
                  />
                )}
                <span className="absolute left-4 top-3 font-display text-4xl font-semibold text-fg/10">{String(i + 1).padStart(2, "0")}</span>
              </div>
              <div className="flex items-end justify-between gap-3 px-3 pb-3 pt-4">
                <div className="min-w-0">
                  <p className="text-[0.65rem] font-semibold uppercase tracking-[0.16em] text-primary">{item.category}</p>
                  <h3 className="font-display mt-1 truncate text-xl">{item.name}</h3>
                  <p className="mt-1 truncate text-sm text-muted">{item.tagline}</p>
                </div>
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-soft transition-all duration-500 group-hover:rotate-45 group-hover:bg-primary group-hover:text-on-primary">
                  <ArrowUpRight size={17} />
                </span>
              </div>
            </article>
          </Link>
        ))}
        <Link
          href="/products"
          className="group grid w-[60vw] shrink-0 snap-start place-items-center rounded-[var(--radius)] border-2 border-dashed border-line p-8 text-center transition hover:border-primary sm:w-[30vw] lg:w-[20vw]"
        >
          <span>
            <span className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-primary text-on-primary transition-transform duration-500 group-hover:rotate-45 group-hover:scale-110">
              <ArrowUpRight size={24} />
            </span>
            <span className="font-display mt-5 block text-2xl">All products</span>
          </span>
        </Link>
      </div>
      <div className="container-x mt-8 hidden lg:block">
        <div className="h-1 overflow-hidden rounded-full bg-fg/10">
          <span ref={bar} className="block h-full origin-left bg-primary" style={{ transform: "scaleX(0)" }} />
        </div>
      </div>
    </section>
  );
}
