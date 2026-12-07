"use client";

import dynamic from "next/dynamic";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import clsx from "clsx";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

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

  if (!items.length) return null;
  const item = items[active];

  return (
    <section ref={section} className="relative" style={{ height: `${items.length * 100 + 40}svh` }} aria-label={title}>
      <div className="sticky top-0 flex h-[100svh] flex-col overflow-hidden" onPointerMove={onPointerMove}>
        {/* Ambient glow that drifts with progress */}
        <div
          className="pointer-events-none absolute inset-0 opacity-70"
          style={{
            background: `radial-gradient(40% 50% at ${55 + Math.sin(progress * 6) * 10}% 55%, color-mix(in oklab, var(--primary) 16%, transparent), transparent 70%)`,
          }}
        />

        <div className="container-x relative z-10 pt-[calc(var(--header-h)+1.5rem)]">
          <p className="text-eyebrow text-primary">{eyebrow}</p>
          <h2 className="font-display text-h2 mt-3 max-w-xl">{title}</h2>
        </div>

        <div className="container-x relative grid flex-1 grid-rows-[1fr_auto] gap-4 pb-10 lg:grid-cols-12 lg:grid-rows-1 lg:items-center">
          {/* Model */}
          <div className="relative order-1 h-full min-h-[34svh] lg:order-2 lg:col-span-7">
            {use3d && near ? (
              <Stage accent={accent} camera={[1.6, 1.0, 2.3]} className="!absolute inset-0">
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
            <span
              aria-hidden
              className="pointer-events-none absolute bottom-0 right-0 font-display leading-none text-fg/[0.05]"
              style={{ fontSize: "clamp(6rem, 18vw, 16rem)" }}
            >
              {String(active + 1).padStart(2, "0")}
            </span>
          </div>

          {/* Copy */}
          <div className="relative order-2 lg:order-1 lg:col-span-5">
            <div key={item.slug} className="max-w-md">
              <p className="text-eyebrow text-muted" style={{ animation: "scFade .8s var(--ease-out-expo) both" }}>
                {item.category ?? "Featured"} {item.code ? `· ${item.code}` : ""}
              </p>
              <h3 className="font-display mt-3 text-4xl md:text-6xl" style={{ animation: "scUp 1s var(--ease-out-expo) 60ms both" }}>
                {item.name}
              </h3>
              <p className="mt-3 text-lg text-primary" style={{ animation: "scUp 1s var(--ease-out-expo) 140ms both" }}>
                {item.tagline}
              </p>
              <p className="mt-4 hidden text-sm leading-relaxed text-fg/70 sm:block" style={{ animation: "scUp 1s var(--ease-out-expo) 200ms both" }}>
                {item.shortDescription}
              </p>
              <dl className="mt-6 hidden grid-cols-2 gap-x-6 gap-y-3 border-t border-line pt-5 text-sm md:grid" style={{ animation: "scFade 1s var(--ease-out-expo) 280ms both" }}>
                {item.specs.slice(0, 4).map((s) => (
                  <div key={s.label}>
                    <dt className="text-xs text-muted">{s.label}</dt>
                    <dd className="mt-0.5">{s.value}</dd>
                  </div>
                ))}
              </dl>
              <Link href={`/products/${item.slug}`} className="btn-primary mt-7" style={{ animation: "scFade 1s var(--ease-out-expo) 340ms both" }}>
                Discover {item.name.split(" ")[0]} <span aria-hidden>→</span>
              </Link>
            </div>

            {/* Step indicator */}
            <ol className="mt-8 flex gap-2" aria-label="Showcase progress">
              {items.map((it, i) => (
                <li key={it.slug} className="h-1 flex-1 overflow-hidden rounded-full bg-fg/10">
                  <span
                    className="block h-full bg-primary transition-[width] duration-300"
                    style={{ width: `${Math.max(0, Math.min(1, progress * items.length - i)) * 100}%` }}
                  />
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
