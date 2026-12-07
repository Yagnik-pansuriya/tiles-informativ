"use client";

import dynamic from "next/dynamic";
import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import clsx from "clsx";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import type { PublicHeroSlide } from "@/lib/types";

gsap.registerPlugin(ScrollTrigger);

const ModelViewer = dynamic(() => import("@/components/three/ModelViewer"), { ssr: false });

const SLIDE_MS = 8000;

export default function Hero({ slides, accent, enable3d }: { slides: PublicHeroSlide[]; accent: string; enable3d: boolean }) {
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);
  const root = useRef<HTMLElement>(null);
  const content = useRef<HTMLDivElement>(null);
  const media = useRef<HTMLDivElement>(null);
  const count = slides.length;

  const go = useCallback((i: number) => setActive(((i % count) + count) % count), [count]);

  useEffect(() => {
    if (count < 2 || paused) return;
    const id = window.setTimeout(() => go(active + 1), SLIDE_MS);
    return () => window.clearTimeout(id);
  }, [active, count, paused, go]);

  // Scroll-out parallax: content lifts and fades, media slowly zooms.
  useEffect(() => {
    if (!root.current) return;
    const ctx = gsap.context(() => {
      gsap.to(content.current, {
        yPercent: -35,
        opacity: 0,
        ease: "none",
        scrollTrigger: { trigger: root.current, start: "top top", end: "bottom top", scrub: true },
      });
      gsap.to(media.current, {
        scale: 1.12,
        yPercent: 12,
        ease: "none",
        scrollTrigger: { trigger: root.current, start: "top top", end: "bottom top", scrub: true },
      });
    }, root);
    return () => ctx.revert();
  }, []);

  if (!count) return <section className="h-[60svh]" />;
  const slide = slides[active];

  return (
    <section
      ref={root}
      className="relative h-[100svh] min-h-[560px] overflow-hidden"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      aria-roledescription="carousel"
      aria-label="Highlights"
    >
      <div ref={media} className="absolute inset-0 will-change-transform">
        {slides.map((s, i) => (
          <div
            key={s.id}
            className={clsx(
              "absolute inset-0 transition-opacity duration-[1400ms] ease-out-expo",
              i === active ? "opacity-100" : "pointer-events-none opacity-0",
            )}
            aria-hidden={i !== active}
          >
            <SlideMedia slide={s} active={i === active} accent={accent} enable3d={enable3d} priority={i === 0} />
            <div
              className="absolute inset-0"
              style={{
                background: `linear-gradient(${s.align === "center" ? "180deg" : "90deg"}, color-mix(in oklab, var(--bg) ${Math.round(
                  s.overlayOpacity * 100 + 30,
                )}%, transparent) 0%, color-mix(in oklab, var(--bg) ${Math.round(s.overlayOpacity * 100)}%, transparent) 45%, transparent 100%)`,
              }}
            />
          </div>
        ))}
        <div className="absolute inset-x-0 bottom-0 h-48 bg-gradient-to-t from-bg to-transparent" />
      </div>

      <div ref={content} className="container-x relative flex h-full flex-col justify-end pb-28 pt-[var(--header-h)] md:justify-center md:pb-0">
        <div key={slide.id} className={clsx("max-w-3xl", slide.align === "center" && "mx-auto text-center")}>
          {slide.eyebrow && (
            <p className="text-eyebrow text-primary animate-[fadeUp_1s_var(--ease-out-expo)_both]">{slide.eyebrow}</p>
          )}
          <h1 className="font-display text-hero mt-5" aria-label={slide.title}>
            {slide.title.split(" ").map((word, i) => (
              <span key={i} className="split-word" aria-hidden>
                <span className="animate-[wordUp_1.2s_var(--ease-out-expo)_both]" style={{ animationDelay: `${120 + i * 70}ms` }}>
                  {word}
                </span>
                {" "}
              </span>
            ))}
          </h1>
          {slide.subtitle && (
            <p
              className={clsx("mt-6 max-w-xl text-base leading-relaxed text-fg/75 md:text-lg", slide.align === "center" && "mx-auto")}
              style={{ animation: "fadeUp 1.2s var(--ease-out-expo) 450ms both" }}
            >
              {slide.subtitle}
            </p>
          )}
          {slide.ctaLabel && slide.ctaHref && (
            <div className={clsx("mt-9 flex flex-wrap gap-3", slide.align === "center" && "justify-center")} style={{ animation: "fadeUp 1.2s var(--ease-out-expo) 600ms both" }}>
              <Link href={slide.ctaHref} className="btn-primary">
                {slide.ctaLabel} <span aria-hidden>→</span>
              </Link>
              <Link href="/collections" className="btn-ghost">
                Collections
              </Link>
            </div>
          )}
        </div>
      </div>

      {count > 1 && (
        <div className="container-x absolute inset-x-0 bottom-8 flex items-center gap-6">
          <span className="font-display text-sm tabular-nums text-fg/60">
            {String(active + 1).padStart(2, "0")} / {String(count).padStart(2, "0")}
          </span>
          <div className="flex flex-1 gap-2 md:max-w-md">
            {slides.map((s, i) => (
              <button
                key={s.id}
                type="button"
                onClick={() => go(i)}
                className="group relative h-6 flex-1"
                aria-label={`Show slide ${i + 1}: ${s.title}`}
                aria-current={i === active}
              >
                <span className="absolute inset-x-0 top-1/2 h-px bg-fg/20" />
                <span
                  key={i === active ? `on-${active}` : "off"}
                  className="absolute left-0 top-1/2 h-px bg-primary"
                  style={{
                    width: i < active ? "100%" : i === active ? undefined : "0%",
                    animation: i === active ? `progress ${SLIDE_MS}ms linear both` : undefined,
                    animationPlayState: paused ? "paused" : "running",
                  }}
                />
              </button>
            ))}
          </div>
          <span className="hidden text-eyebrow text-fg/50 md:block">Scroll ↓</span>
        </div>
      )}

      <style>{`
        @keyframes fadeUp { from { opacity: 0; transform: translateY(24px) } to { opacity: 1; transform: none } }
        @keyframes wordUp { from { transform: translateY(105%) } to { transform: none } }
        @keyframes progress { from { width: 0% } to { width: 100% } }
        @keyframes kenburns { from { transform: scale(1.04) } to { transform: scale(1.14) } }
      `}</style>
    </section>
  );
}

function SlideMedia({ slide, active, accent, enable3d, priority }: { slide: PublicHeroSlide; active: boolean; accent: string; enable3d: boolean; priority: boolean }) {
  const video = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const v = video.current;
    if (!v) return;
    if (active) v.play().catch(() => {});
    else v.pause();
  }, [active]);

  if (slide.mediaType === "VIDEO" && slide.mediaUrl) {
    return (
      <video
        ref={video}
        className="absolute inset-0 h-full w-full object-cover"
        src={slide.mediaUrl}
        poster={slide.posterUrl ?? undefined}
        muted
        loop
        playsInline
        autoPlay={active}
        preload={active ? "auto" : "metadata"}
      />
    );
  }

  if (slide.mediaType === "MODEL" && slide.mediaUrl) {
    return (
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_70%_50%,color-mix(in_oklab,var(--primary)_14%,transparent),transparent_60%)]">
        {slide.posterUrl && <Image src={slide.posterUrl} alt="" fill className="object-cover opacity-40" sizes="100vw" />}
        {enable3d && active && (
          <div className="absolute inset-y-0 right-0 w-full md:w-[60%]">
            <ModelViewer url={slide.mediaUrl} interactive={false} autoRotate float accent={accent} />
          </div>
        )}
      </div>
    );
  }

  if (slide.mediaUrl) {
    return (
      <Image
        src={slide.mediaUrl}
        alt=""
        fill
        priority={priority}
        sizes="100vw"
        className="object-cover"
        style={{ animation: active ? "kenburns 12s ease-out both" : undefined }}
      />
    );
  }
  return null;
}
