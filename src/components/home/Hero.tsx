"use client";

import dynamic from "next/dynamic";
import Image from "next/image";
import Link from "next/link";
import { Fragment, useCallback, useEffect, useRef, useState } from "react";
import clsx from "clsx";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { ArrowLeft, ArrowRight, ArrowUpRight, Box, Play } from "lucide-react";
import { emphasisWords, stripEmphasis } from "@/lib/emphasis";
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

  // Scroll-out: content lifts and fades, media slowly zooms (desktop only).
  useEffect(() => {
    const mm = gsap.matchMedia();
    mm.add("(min-width: 1024px) and (prefers-reduced-motion: no-preference)", () => {
      const st = { trigger: root.current, start: "top top", end: "bottom top", scrub: true };
      gsap.to(content.current, { yPercent: -30, opacity: 0, ease: "none", scrollTrigger: st });
      gsap.to(media.current, { scale: 1.1, ease: "none", scrollTrigger: st });
    });
    return () => mm.revert();
  }, []);

  if (!count) return <section className="h-[60svh]" />;
  const slide = slides[active];
  const center = slide.align === "center";

  return (
    <section
      ref={root}
      className="relative px-3 pt-3 md:px-5 md:pt-4"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      aria-roledescription="carousel"
      aria-label="Highlights"
    >
      <div className="relative flex flex-col overflow-hidden rounded-[calc(var(--radius)*1.5)] bg-soft lg:h-[calc(100svh-2rem)] lg:min-h-[640px]">
        <div className="blob -left-24 top-10 h-96 w-96 bg-primary/20" />
        <div className="blob right-10 top-1/3 h-80 w-80 bg-accent/25" style={{ animationDelay: "-5s" }} />

        {/* Copy */}
        <div
          ref={content}
          className={clsx(
            "relative z-10 order-1 px-5 pb-8 pt-[calc(var(--header-h)+2rem)] sm:px-8 lg:absolute lg:inset-0 lg:flex lg:flex-col lg:justify-end lg:p-14 lg:pb-16 xl:p-20",
            center && "text-center lg:items-center",
          )}
        >
          <div key={slide.id} className={clsx("max-w-3xl", center && "mx-auto")}>
            {slide.eyebrow && (
              <p className="tag" style={{ animation: "heroFade 1s var(--ease-out-expo) both" }}>
                {slide.eyebrow}
              </p>
            )}
            <h1 className="font-display text-hero mt-6" aria-label={stripEmphasis(slide.title)}>
              {emphasisWords(slide.title).map((w, i) => (
                <Fragment key={i}>
                  <span className="split-word" aria-hidden>
                    <span className="animate-[wordUp_1.2s_var(--ease-out-expo)_both]" style={{ animationDelay: `${120 + i * 70}ms` }}>
                      {w.em ? <span className="em">{w.word}</span> : w.word}
                      {w.tail}
                    </span>
                  </span>{" "}
                </Fragment>
              ))}
            </h1>
            {slide.subtitle && (
              <p
                className={clsx("mt-6 max-w-xl text-base leading-relaxed text-fg/70 md:text-lg", center && "mx-auto")}
                style={{ animation: "heroFade 1.2s var(--ease-out-expo) 450ms both" }}
              >
                {slide.subtitle}
              </p>
            )}
            <div className={clsx("mt-8 flex flex-wrap gap-3", center && "justify-center")} style={{ animation: "heroFade 1.2s var(--ease-out-expo) 600ms both" }}>
              {slide.ctaLabel && slide.ctaHref && (
                <Link href={slide.ctaHref} className="btn-primary">
                  {slide.ctaLabel}
                  <span className="btn-icon">
                    <ArrowUpRight size={16} />
                  </span>
                </Link>
              )}
              <Link href="/collections" className="btn-ghost">
                Collections
              </Link>
            </div>
          </div>
        </div>

        {/* Media: its own 4:3 card on small screens, full-bleed behind the copy on desktop */}
        <div className="relative order-2 mx-3 mb-3 aspect-[4/3] overflow-hidden rounded-[var(--radius)] sm:mx-5 sm:mb-5 lg:absolute lg:inset-0 lg:m-0 lg:aspect-auto lg:rounded-none">
          <div ref={media} className="absolute inset-0 will-change-transform">
            {slides.map((s, i) => (
              <div
                key={s.id}
                className={clsx(
                  "absolute inset-0 transition-all duration-[1400ms] ease-out-expo",
                  i === active ? "scale-100 opacity-100" : "pointer-events-none scale-105 opacity-0",
                )}
                aria-hidden={i !== active}
              >
                <SlideMedia slide={s} active={i === active} accent={accent} enable3d={enable3d} priority={i === 0} />
              </div>
            ))}
          </div>
          {/* Wash behind the copy (desktop), strength set per slide in admin */}
          <div
            className="absolute inset-0 hidden lg:block"
            style={{
              background: `linear-gradient(${center ? "0deg" : "90deg"}, color-mix(in oklab, var(--bg) ${Math.min(96, Math.round(slide.overlayOpacity * 100 + 45))}%, transparent) 0%, color-mix(in oklab, var(--bg) ${Math.round(
                slide.overlayOpacity * 100,
              )}%, transparent) 38%, transparent 70%)`,
              transition: "background 1s",
            }}
          />
        </div>

        {/* Slide navigator */}
        {count > 1 && (
          <>
            <div className="glass absolute bottom-8 right-8 z-20 hidden w-[22rem] rounded-[var(--radius)] p-2 shadow-lift xl:block">
              <ul className="space-y-1">
                {slides.map((s, i) => (
                  <li key={s.id}>
                    <button
                      type="button"
                      onClick={() => go(i)}
                      className={clsx(
                        "group relative flex w-full items-center gap-3 overflow-hidden rounded-[calc(var(--radius)-8px)] p-2 text-left transition",
                        i === active ? "bg-surface shadow-soft" : "hover:bg-surface/60",
                      )}
                      aria-label={`Show slide ${i + 1}: ${stripEmphasis(s.title)}`}
                      aria-current={i === active}
                    >
                      <span className="studio relative grid h-12 w-16 shrink-0 place-items-center overflow-hidden rounded-lg">
                        <Thumb slide={s} />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block text-[0.65rem] font-semibold uppercase tracking-[0.16em] text-muted">{s.eyebrow || `Slide ${i + 1}`}</span>
                        <span className="mt-0.5 block truncate text-sm font-medium">{stripEmphasis(s.title)}</span>
                      </span>
                      <span className="absolute inset-x-2 bottom-0 h-0.5 overflow-hidden rounded-full">
                        {i === active && (
                          <span
                            key={`p-${active}`}
                            className="block h-full bg-primary"
                            style={{ animation: `heroProgress ${SLIDE_MS}ms linear both`, animationPlayState: paused ? "paused" : "running" }}
                          />
                        )}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            </div>

            <div className="relative z-20 order-3 flex items-center justify-between gap-4 px-5 pb-5 sm:px-8 lg:absolute lg:bottom-8 lg:left-14 lg:right-auto lg:p-0 xl:hidden">
              <div className="flex gap-1.5">
                {slides.map((s, i) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => go(i)}
                    className="relative h-2 overflow-hidden rounded-full bg-fg/15 transition-all duration-500"
                    style={{ width: i === active ? 40 : 8 }}
                    aria-label={`Show slide ${i + 1}`}
                    aria-current={i === active}
                  >
                    {i === active && (
                      <span
                        key={`m-${active}`}
                        className="absolute inset-y-0 left-0 bg-primary"
                        style={{ animation: `heroProgress ${SLIDE_MS}ms linear both`, animationPlayState: paused ? "paused" : "running" }}
                      />
                    )}
                  </button>
                ))}
              </div>
              <div className="flex gap-2">
                <button type="button" onClick={() => go(active - 1)} className="grid h-10 w-10 place-items-center rounded-full border border-line bg-surface" aria-label="Previous slide">
                  <ArrowLeft size={16} />
                </button>
                <button type="button" onClick={() => go(active + 1)} className="grid h-10 w-10 place-items-center rounded-full border border-line bg-surface" aria-label="Next slide">
                  <ArrowRight size={16} />
                </button>
              </div>
            </div>
          </>
        )}
      </div>

      <style>{`
        @keyframes heroFade { from { opacity: 0; transform: translateY(24px) } to { opacity: 1; transform: none } }
        @keyframes wordUp { from { transform: translateY(110%) rotate(4deg) } to { transform: none } }
        @keyframes heroProgress { from { width: 0% } to { width: 100% } }
        @keyframes kenburns { from { transform: scale(1.02) } to { transform: scale(1.1) } }
      `}</style>
    </section>
  );
}

function Thumb({ slide }: { slide: PublicHeroSlide }) {
  const src = slide.mediaType === "IMAGE" ? slide.mediaUrl : slide.posterUrl;
  if (src) return <Image src={src} alt="" fill sizes="64px" className="object-cover" />;
  return slide.mediaType === "MODEL" ? <Box size={18} className="text-primary" /> : <Play size={16} className="text-primary" />;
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
        className="absolute inset-0 h-full w-full object-cover object-[68%_50%]"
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
      <div className="studio absolute inset-0">
        {slide.posterUrl && <Image src={slide.posterUrl} alt="" fill className="object-cover opacity-40" sizes="100vw" />}
        {enable3d && active && (
          <div className="absolute inset-0 lg:left-auto lg:w-[62%]">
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
        className="object-cover object-[68%_50%]"
        style={{ animation: active ? "kenburns 12s ease-out both" : undefined }}
      />
    );
  }
  return null;
}
