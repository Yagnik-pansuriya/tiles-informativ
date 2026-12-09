"use client";

import dynamic from "next/dynamic";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import clsx from "clsx";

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

// Featured products: normal page flow (no scroll pinning). Product photo by default, optional live 3D,
// thumbnails + arrows to switch, gentle auto-advance that stops on interaction.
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
  const pointer = useRef({ x: 0, y: 0 });
  const [active, setActive] = useState(0);
  const [view3d, setView3d] = useState(false);
  const [paused, setPaused] = useState(false);
  const count = items.length;

  useEffect(() => {
    if (paused || view3d || count < 2) return;
    const id = window.setInterval(() => setActive((a) => (a + 1) % count), 6500);
    return () => window.clearInterval(id);
  }, [paused, view3d, count]);

  if (!count) return null;
  const item = items[active];
  const can3d = enable3d && !!item.modelUrl;
  const go = (i: number) => {
    setPaused(true);
    setActive((i + count) % count);
  };
  const onPointerMove = (e: React.PointerEvent) => {
    const r = e.currentTarget.getBoundingClientRect();
    pointer.current = { x: ((e.clientX - r.left) / r.width) * 2 - 1, y: ((e.clientY - r.top) / r.height) * 2 - 1 };
  };

  return (
    <section className="relative py-20 md:py-28" aria-label={title}>
      <div className="container-x">
        <p className="text-eyebrow text-primary" data-reveal>{eyebrow}</p>
        <h2 className="font-display text-h2 mt-3 max-w-xl" data-reveal>{title}</h2>

        <div className="mt-12 grid items-center gap-10 lg:grid-cols-12 lg:gap-14">
          {/* Visual */}
          <div className="lg:col-span-7">
            <div
              className="relative aspect-square max-h-[70svh] w-full overflow-hidden rounded-[var(--radius)] border border-line bg-surface"
              onPointerMove={onPointerMove}
            >
              {view3d && can3d ? (
                <Stage accent={accent} camera={[1.5, 1.0, 2.2]} className="!absolute inset-0">
                  <ShowcaseModels key={item.slug} items={[{ url: item.modelUrl!, scale: item.modelScale }]} active={0} pointer={pointer} />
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
                        priority={i === 0}
                        sizes="(min-width: 1024px) 58vw, 100vw"
                        className={clsx("object-cover transition-opacity duration-700", i === active ? "opacity-100" : "opacity-0")}
                      />
                    ),
                )
              )}
              {can3d && (
                <button
                  type="button"
                  onClick={() => {
                    setView3d((v) => !v);
                    setPaused(true);
                  }}
                  className="absolute bottom-4 left-4 z-10 rounded-full border border-line bg-bg/80 px-4 py-2 text-xs uppercase tracking-widest backdrop-blur transition hover:border-primary hover:text-primary"
                >
                  {view3d ? "Show photo" : "View in 3D"}
                </button>
              )}
              <span aria-hidden className="pointer-events-none absolute right-5 top-3 font-display text-6xl leading-none text-black/20">
                {String(active + 1).padStart(2, "0")}
              </span>
            </div>
          </div>

          {/* Copy */}
          <div className="lg:col-span-5" onMouseEnter={() => setPaused(true)}>
            <div key={item.slug} className="max-w-md">
              <p className="text-eyebrow text-muted" style={{ animation: "scFade .6s both" }}>
                {item.category ?? "Featured"} {item.code ? `· ${item.code}` : ""}
              </p>
              <h3 className="font-display mt-3 text-4xl md:text-5xl" style={{ animation: "scUp .7s var(--ease-out-expo) both" }}>
                {item.name}
              </h3>
              <p className="mt-3 text-lg text-primary" style={{ animation: "scUp .7s var(--ease-out-expo) 60ms both" }}>
                {item.tagline}
              </p>
              <p className="mt-4 text-sm leading-relaxed text-fg/70" style={{ animation: "scUp .7s var(--ease-out-expo) 120ms both" }}>
                {item.shortDescription}
              </p>
              <dl className="mt-6 grid grid-cols-2 gap-x-6 gap-y-3 border-t border-line pt-5 text-sm" style={{ animation: "scFade .8s .2s both" }}>
                {item.specs.slice(0, 4).map((s) => (
                  <div key={s.label}>
                    <dt className="text-xs text-muted">{s.label}</dt>
                    <dd className="mt-0.5">{s.value}</dd>
                  </div>
                ))}
              </dl>
              <Link href={`/products/${item.slug}`} className="btn-primary mt-7">
                Discover {item.name.split(" ")[0]} <span aria-hidden>→</span>
              </Link>
            </div>

            <div className="mt-8 flex items-center gap-3">
              <button type="button" onClick={() => go(active - 1)} aria-label="Previous product" className="flex h-11 w-11 items-center justify-center rounded-full border border-line transition hover:border-primary hover:text-primary">←</button>
              <button type="button" onClick={() => go(active + 1)} aria-label="Next product" className="flex h-11 w-11 items-center justify-center rounded-full border border-line transition hover:border-primary hover:text-primary">→</button>
              <ol className="ml-2 flex flex-1 gap-2" aria-label="Choose product">
                {items.map((it, i) => (
                  <li key={it.slug} className="flex-1">
                    <button
                      type="button"
                      onClick={() => go(i)}
                      aria-label={it.name}
                      aria-current={i === active}
                      className="block h-6 w-full"
                    >
                      <span className={clsx("block h-1 rounded-full transition-colors", i === active ? "bg-primary" : "bg-fg/15 hover:bg-fg/30")} />
                    </button>
                  </li>
                ))}
              </ol>
            </div>
          </div>
        </div>
      </div>
      <style>{`
        @keyframes scUp { from { opacity: 0; transform: translateY(18px) } to { opacity: 1; transform: none } }
        @keyframes scFade { from { opacity: 0 } to { opacity: 1 } }
      `}</style>
    </section>
  );
}
