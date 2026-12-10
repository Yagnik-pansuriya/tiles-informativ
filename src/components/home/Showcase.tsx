"use client";

import dynamic from "next/dynamic";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import clsx from "clsx";
import Magnetic from "@/components/site/Magnetic";
import SplitHeading, { SplitWords } from "@/components/site/SplitHeading";
import type { TurntableState } from "@/components/three/Turntable";
import { useScrollProgress } from "@/lib/use-scroll-progress";

const Turntable = dynamic(() => import("@/components/three/Turntable"), { ssr: false });

export type ShowcaseItem = {
  slug: string;
  name: string;
  code: string | null;
  tagline: string;
  shortDescription: string;
  category: string | null;
  modelUrl: string | null;
  modelScale: number;
  coverImage: string | null;
  specs: { label: string; value: string }[];
};

// Scroll distance per product while the section stays on screen.
const STEP_SVH = 55;

// "Potter's wheel": featured products stand on a turntable that scrolling turns, bringing each
// piece to the front. Uses live 3D when every item has a model, otherwise a CSS 3D ring of photos.
export default function Showcase({ items, eyebrow, title, accent, enable3d }: { items: ShowcaseItem[]; eyebrow: string; title: string; accent: string; enable3d: boolean }) {
  const section = useRef<HTMLElement>(null);
  const ring = useRef<HTMLDivElement>(null);
  const wheel = useRef<TurntableState>({ position: 0, pointerX: 0, pointerY: 0 });
  const [active, setActive] = useState(0);
  const [near, setNear] = useState(false);
  const [onScreen, setOnScreen] = useState(false);
  const count = items.length;
  const use3d = enable3d && count > 0 && items.every((i) => i.modelUrl);

  useScrollProgress(section, (p) => {
    const position = p * Math.max(0, count - 1);
    wheel.current.position = position;
    setActive(Math.round(position));
    ring.current?.style.setProperty("--pos", String(position));
  });

  // Mount the canvas shortly before the section arrives; pause it once it has left.
  useEffect(() => {
    if (!section.current) return;
    const pre = new IntersectionObserver(([e]) => e.isIntersecting && setNear(true), { rootMargin: "100% 0px" });
    const vis = new IntersectionObserver(([e]) => setOnScreen(e.isIntersecting));
    pre.observe(section.current);
    vis.observe(section.current);
    return () => {
      pre.disconnect();
      vis.disconnect();
    };
  }, []);

  if (!count) return null;
  const item = items[active];

  const goTo = (i: number) => {
    const el = section.current;
    if (!el) return;
    const top = el.getBoundingClientRect().top + window.scrollY;
    window.scrollTo({ top: top + (i / Math.max(1, count - 1)) * (el.offsetHeight - window.innerHeight), behavior: "smooth" });
  };
  const onPointerMove = (e: React.PointerEvent) => {
    wheel.current.pointerX = (e.clientX / window.innerWidth) * 2 - 1;
    wheel.current.pointerY = (e.clientY / window.innerHeight) * 2 - 1;
  };

  return (
    <section ref={section} className="relative" style={{ height: `${100 + Math.max(0, count - 1) * STEP_SVH}svh` }} aria-label={title} onPointerMove={onPointerMove}>
      <div className="sticky top-0 flex h-[100svh] flex-col overflow-hidden pt-[calc(var(--header-h)+1.5rem)] md:pt-[calc(var(--header-h)+2.5rem)]">
        <div className="container-x flex items-end justify-between gap-6">
          <div>
            <p className="chip" data-reveal>
              {eyebrow}
            </p>
            <SplitHeading text={title} className="font-display text-h2 mt-4 max-w-xl" />
          </div>
          <p className="hidden font-display text-[clamp(4rem,9vw,9rem)] leading-none text-outline lg:block" aria-hidden>
            {String(active + 1).padStart(2, "0")}
          </p>
        </div>

        <div className="container-x grid min-h-0 flex-1 grid-rows-[1fr_auto] gap-4 pb-6 lg:grid-cols-12 lg:grid-rows-1 lg:gap-10 lg:pb-10">
          {/* Visual */}
          <div className="relative min-h-0 lg:col-span-7">
            <div aria-hidden className="absolute inset-x-[8%] bottom-[6%] top-[12%] rounded-full opacity-60 blur-3xl" style={{ background: "radial-gradient(closest-side, color-mix(in oklab, var(--primary) 30%, transparent), transparent)" }} />
            {use3d ? (
              near && <Turntable items={items.map((i) => ({ url: i.modelUrl!, scale: i.modelScale }))} state={wheel} accent={accent} active={onScreen} />
            ) : (
              <div className="absolute inset-0 flex items-center justify-center [perspective:1600px]">
                <div
                  ref={ring}
                  className="relative h-[min(46vw,300px)] w-[var(--cw)] [--cw:34vw] [transform-style:preserve-3d] md:h-[min(22vw,320px)] md:[--cw:min(16vw,230px)]"
                  style={{ transform: `translateZ(calc(var(--cw) * ${-ringDepth(count)})) rotateY(calc(var(--pos, 0) * ${-360 / count}deg))`, transition: "transform .6s var(--ease-out-expo)" }}
                >
                  {items.map((it, i) => (
                    <Link
                      key={it.slug}
                      href={`/products/${it.slug}`}
                      className={clsx("absolute inset-0 overflow-hidden rounded-[var(--radius)] border border-line bg-surface transition-opacity duration-500 [backface-visibility:hidden]", i === active ? "opacity-100" : "opacity-60")}
                      style={{ transform: `rotateY(${(i * 360) / count}deg) translateZ(calc(var(--cw) * ${ringDepth(count)}))` }}
                      tabIndex={i === active ? 0 : -1}
                      data-cursor="View"
                    >
                      {it.coverImage && <Image src={it.coverImage} alt={it.name} fill sizes="(min-width: 768px) 16vw, 34vw" className="object-cover" />}
                    </Link>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Copy */}
          <div className="relative flex flex-col justify-center lg:col-span-5">
            <div key={item.slug} className="max-w-md">
              <p className="rise-in text-eyebrow text-muted">
                {item.category ?? "Featured"} {item.code ? `· ${item.code}` : ""}
              </p>
              <h3 className="word-in mt-3 font-display text-4xl md:text-5xl xl:text-6xl" aria-label={item.name}>
                <SplitWords text={item.name} />
              </h3>
              <p className="rise-in mt-3 font-display text-xl italic text-primary md:text-2xl" style={{ "--d": "120ms" } as React.CSSProperties}>
                {item.tagline}
              </p>
              <p className="rise-in mt-4 hidden text-sm leading-relaxed text-fg/70 md:block" style={{ "--d": "180ms" } as React.CSSProperties}>
                {item.shortDescription}
              </p>
              <dl className="rise-in mt-5 hidden grid-cols-2 gap-x-6 gap-y-3 border-t border-line pt-5 text-sm md:grid" style={{ "--d": "240ms" } as React.CSSProperties}>
                {item.specs.slice(0, 4).map((s) => (
                  <div key={s.label}>
                    <dt className="text-xs text-muted">{s.label}</dt>
                    <dd className="mt-0.5">{s.value}</dd>
                  </div>
                ))}
              </dl>
              <div className="rise-in mt-6" style={{ "--d": "300ms" } as React.CSSProperties}>
                <Magnetic>
                  <Link href={`/products/${item.slug}`} className="btn-primary">
                    Discover {item.name.split(" ")[0]} <span aria-hidden>→</span>
                  </Link>
                </Magnetic>
              </div>
            </div>

            {/* Index of pieces; also jumps the wheel */}
            <ol className="mt-6 flex gap-2 lg:mt-8 lg:grid lg:grid-cols-2 lg:gap-x-6 lg:gap-y-0" aria-label="Choose product">
              {items.map((it, i) => (
                <li key={it.slug} className="flex-1 lg:flex-none">
                  <button type="button" onClick={() => goTo(i)} aria-current={i === active} aria-label={it.name} className="group flex w-full items-center gap-3 py-2 text-left">
                    <span className={clsx("h-1 w-full shrink-0 rounded-full transition-all duration-500 lg:h-px", i === active ? "bg-primary lg:w-10" : "bg-fg/15 lg:w-4 group-hover:bg-fg/40")} />
                    <span className={clsx("hidden truncate text-sm transition-colors lg:inline", i === active ? "text-fg" : "text-muted group-hover:text-fg")}>{it.name}</span>
                  </button>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </div>
    </section>
  );
}

// Distance from the ring's centre to each card, in card widths, so neighbours just touch.
const ringDepth = (n: number) => (n < 3 ? 0.8 : 0.62 / Math.tan(Math.PI / n));
