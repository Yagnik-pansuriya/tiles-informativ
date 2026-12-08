"use client";

import dynamic from "next/dynamic";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import clsx from "clsx";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { ArrowUpRight } from "lucide-react";
import RichText from "@/components/site/RichText";
import { getLenis } from "@/components/site/SmoothScroll";

gsap.registerPlugin(ScrollTrigger);

const Stage = dynamic(() => import("@/components/three/Stage"), { ssr: false });
const ShowcaseModels = dynamic(() => import("@/components/three/ShowcaseModels"), { ssr: false });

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

// Pinned section: scrolling steps through featured products; the 3D model swaps and
// the copy animates for each one.
export default function Showcase({
  items,
  eyebrow,
  title,
  accent,
  enable3d,
}: {
  items: ShowcaseItem[];
  eyebrow: string;
  title: string;
  accent: string;
  enable3d: boolean;
}) {
  const section = useRef<HTMLElement>(null);
  const pointer = useRef({ x: 0, y: 0 });
  const [active, setActive] = useState(0);
  const [progress, setProgress] = useState(0);
  const [inView, setInView] = useState(false);
  const models = items.filter((i) => i.modelUrl).map((i) => ({ url: i.modelUrl!, scale: i.modelScale }));
  const use3d = enable3d && models.length === items.length;

  useEffect(() => {
    if (!section.current) return;
    const st = ScrollTrigger.create({
      trigger: section.current,
      start: "top top",
      end: "bottom bottom",
      onUpdate: (self) => {
        setProgress(self.progress);
        setActive(Math.min(items.length - 1, Math.floor(self.progress * items.length)));
      },
      onToggle: (self) => setInView(self.isActive),
    });
    return () => st.kill();
  }, [items.length]);

  // Mount the canvas only once the section approaches the viewport.
  const [near, setNear] = useState(false);
  useEffect(() => {
    if (!section.current) return;
    const io = new IntersectionObserver(([e]) => e.isIntersecting && setNear(true), { rootMargin: "50% 0px" });
    io.observe(section.current);
    return () => io.disconnect();
  }, []);

  const onPointerMove = (e: React.PointerEvent) => {
    const r = e.currentTarget.getBoundingClientRect();
    pointer.current = { x: ((e.clientX - r.left) / r.width) * 2 - 1, y: ((e.clientY - r.top) / r.height) * 2 - 1 };
  };

  // Jump to the scroll position where step i is centred.
  const jump = (i: number) => {
    const el = section.current;
    if (!el) return;
    const top = el.getBoundingClientRect().top + window.scrollY;
    const y = top + ((i + 0.5) / items.length) * (el.offsetHeight - window.innerHeight);
    const lenis = getLenis();
    if (lenis) lenis.scrollTo(y, { duration: 1.2 });
    else window.scrollTo({ top: y, behavior: "smooth" });
  };

  if (!items.length) return null;
  const item = items[active];

  return (
    <section ref={section} className="relative" style={{ height: `${items.length * 85 + 40}svh` }} aria-label={title.replace(/\*/g, "")}>
      <div className="sticky top-0 flex h-svh flex-col overflow-hidden" onPointerMove={onPointerMove}>
        <div className="container-x relative z-10 flex items-end justify-between gap-6 pt-[calc(var(--header-h)+1.25rem)]">
          <div>
            <p className="tag">{eyebrow}</p>
            <h2 className="font-display text-h2 mt-4 max-w-xl">
              <RichText text={title} />
            </h2>
          </div>
          <p className="hidden font-display text-sm tabular-nums text-muted md:block">
            <span className="text-3xl text-fg">{String(active + 1).padStart(2, "0")}</span> / {String(items.length).padStart(2, "0")}
          </p>
        </div>

        <div className="container-x relative grid min-h-0 flex-1 grid-rows-[minmax(0,1fr)_auto] gap-5 pb-6 pt-5 lg:grid-cols-12 lg:grid-rows-1 lg:items-stretch lg:gap-8 lg:pb-10">
          {/* Stage */}
          <div className="studio relative order-1 min-h-[30svh] overflow-hidden rounded-[calc(var(--radius)*1.3)] border border-line lg:order-2 lg:col-span-7">
            <div
              className="pointer-events-none absolute inset-0"
              style={{
                background: `radial-gradient(45% 50% at ${50 + Math.sin(progress * 6) * 12}% 60%, color-mix(in oklab, var(--primary) 16%, transparent), transparent 70%)`,
              }}
            />
            <span
              aria-hidden
              className="text-gradient pointer-events-none absolute -bottom-4 right-4 font-display font-semibold leading-none opacity-20"
              style={{ fontSize: "clamp(6rem, 16vw, 15rem)" }}
            >
              {String(active + 1).padStart(2, "0")}
            </span>
            {use3d && near ? (
              <Stage accent={accent} camera={[1.6, 1.0, 2.3]} className="absolute! inset-0">
                <ShowcaseModels items={models} active={active} pointer={pointer} />
              </Stage>
            ) : (
              items.map(
                (it, i) =>
                  it.coverImage && (
                    <Image
                      key={it.slug}
                      src={it.coverImage}
                      alt={it.name}
                      fill
                      sizes="(min-width: 1024px) 55vw, 100vw"
                      className={clsx("object-contain transition-all duration-1000 ease-out-expo", i === active ? "scale-100 opacity-100" : "scale-90 opacity-0")}
                    />
                  ),
              )
            )}
            {item.category && (
              <span className="glass absolute left-4 top-4 rounded-full px-3 py-1.5 text-[0.65rem] font-semibold uppercase tracking-[0.16em] text-fg/80">
                {item.category}
              </span>
            )}
            <span className="absolute bottom-4 left-4 hidden text-xs text-muted sm:block">Move your cursor to tilt</span>
          </div>

          {/* Copy */}
          <div className="relative order-2 flex flex-col justify-center lg:order-1 lg:col-span-5">
            <div key={item.slug} className="max-w-md">
              <p className="text-eyebrow text-primary" style={{ animation: "scFade .8s var(--ease-out-expo) both" }}>
                {item.code ?? "Featured"}
              </p>
              <h3 className="font-display mt-2 text-3xl md:text-5xl" style={{ animation: "scUp 1s var(--ease-out-expo) 60ms both" }}>
                {item.name}
              </h3>
              <p className="mt-2 text-base text-fg/70 md:text-lg" style={{ animation: "scUp 1s var(--ease-out-expo) 140ms both" }}>
                {item.tagline}
              </p>
              <dl className="mt-6 hidden grid-cols-2 gap-2 md:grid" style={{ animation: "scFade 1s var(--ease-out-expo) 260ms both" }}>
                {item.specs.slice(0, 4).map((s) => (
                  <div key={s.label} className="rounded-xl border border-line bg-surface px-3.5 py-2.5">
                    <dt className="text-[0.7rem] text-muted">{s.label}</dt>
                    <dd className="mt-0.5 truncate text-sm font-medium">{s.value}</dd>
                  </div>
                ))}
              </dl>
              <Link href={`/products/${item.slug}`} className="btn-primary mt-6" style={{ animation: "scFade 1s var(--ease-out-expo) 340ms both" }}>
                Discover {item.name.split(" ")[0]}
                <span className="btn-icon">
                  <ArrowUpRight size={16} />
                </span>
              </Link>
            </div>

            {/* Steps */}
            <ol className="mt-6 flex gap-1.5 lg:mt-10" aria-label="Showcase steps">
              {items.map((it, i) => (
                <li key={it.slug} className="flex-1">
                  <button type="button" onClick={() => jump(i)} className="group block w-full py-2 text-left" aria-label={`Show ${it.name}`} aria-current={i === active}>
                    <span className="block h-1 overflow-hidden rounded-full bg-fg/10">
                      <span
                        className="block h-full bg-primary transition-[width] duration-300"
                        style={{ width: `${Math.max(0, Math.min(1, progress * items.length - i)) * 100}%` }}
                      />
                    </span>
                    <span className={clsx("mt-2 hidden truncate text-[0.7rem] transition-colors lg:block", i === active ? "text-fg" : "text-muted group-hover:text-fg")}>
                      {it.name}
                    </span>
                  </button>
                </li>
              ))}
            </ol>
          </div>
        </div>
        {inView && <span className="sr-only" aria-live="polite">{item.name}</span>}
      </div>
      <style>{`
        @keyframes scUp { from { opacity: 0; transform: translateY(28px) } to { opacity: 1; transform: none } }
        @keyframes scFade { from { opacity: 0 } to { opacity: 1 } }
      `}</style>
    </section>
  );
}
