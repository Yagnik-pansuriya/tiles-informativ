"use client";

import dynamic from "next/dynamic";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import clsx from "clsx";
import Magnetic from "@/components/site/Magnetic";
import { SplitWords } from "@/components/site/SplitHeading";
import type { GlazeState } from "@/components/three/GlazeScene";
import { plainText } from "@/lib/emphasis";
import type { PublicHeroSlide } from "@/lib/types";
import { useScrollProgress } from "@/lib/use-scroll-progress";

const GlazeScene = dynamic(() => import("@/components/three/GlazeScene"), { ssr: false });

// Extra scroll distance per slide while the hero stays on screen.
const ACT_SVH = 70;

// Sticky scroll story: each active hero slide is one "act". Scrolling moves through the acts,
// crossfades the media inside the arch and floats the GLB of 3D-model slides beside the copy.
export default function Hero({ slides, accent, enable3d }: { slides: PublicHeroSlide[]; accent: string; enable3d: boolean }) {
  const root = useRef<HTMLElement>(null);
  const arch = useRef<HTMLDivElement>(null);
  const glaze = useRef<GlazeState>({ progress: 0, pointerX: 0, pointerY: 0 });
  const [act, setAct] = useState(0);
  const [progress, setProgress] = useState(0);
  const [onScreen, setOnScreen] = useState(true);
  const count = slides.length;

  useScrollProgress(root, (p) => {
    glaze.current.progress = p;
    setProgress(p);
    setAct(Math.min(count - 1, Math.floor(p * count * 0.999)));
    if (arch.current) arch.current.style.setProperty("--p", String(p));
  });

  // Stop rendering WebGL once the hero has scrolled away.
  useEffect(() => {
    if (!root.current) return;
    const io = new IntersectionObserver(([e]) => setOnScreen(e.isIntersecting));
    io.observe(root.current);
    return () => io.disconnect();
  }, []);

  const onPointerMove = (e: React.PointerEvent) => {
    glaze.current.pointerX = (e.clientX / window.innerWidth) * 2 - 1;
    glaze.current.pointerY = (e.clientY / window.innerHeight) * 2 - 1;
  };

  const goTo = (i: number) => {
    const el = root.current;
    if (!el) return;
    const top = el.getBoundingClientRect().top + window.scrollY;
    window.scrollTo({ top: top + ((i + 0.02) / count) * (el.offsetHeight - window.innerHeight), behavior: "smooth" });
  };

  if (!count) return <section className="h-[60svh]" />;
  const slide = slides[act];
  const modelUrl = slide.mediaType === "MODEL" ? slide.mediaUrl : null;

  return (
    <section
      ref={root}
      className="relative"
      style={{ height: `${100 + Math.max(1, count - 1) * ACT_SVH}svh` }}
      onPointerMove={onPointerMove}
      aria-roledescription="carousel"
      aria-label="Highlights"
    >
      <div className="sticky top-0 h-[100svh] overflow-hidden">
        {/* Backdrop: drifting glow + fine architectural grid */}
        <div aria-hidden className="absolute inset-0">
          <div className="aura -left-[10%] top-[10%] h-[50vh] w-[50vh]" style={{ background: "color-mix(in oklab, var(--primary) 35%, transparent)" }} />
          <div className="aura bottom-[5%] right-[5%] h-[45vh] w-[45vh]" style={{ background: "color-mix(in oklab, var(--accent) 30%, transparent)", animationDelay: "-6s" }} />
          <div
            className="absolute inset-0 opacity-[0.35]"
            style={{
              backgroundImage: "linear-gradient(var(--line) 1px, transparent 1px), linear-gradient(90deg, var(--line) 1px, transparent 1px)",
              backgroundSize: "88px 88px",
              maskImage: "radial-gradient(ellipse 70% 60% at 60% 45%, black, transparent 75%)",
              WebkitMaskImage: "radial-gradient(ellipse 70% 60% at 60% 45%, black, transparent 75%)",
            }}
          />
        </div>

        {/* Arch window with the slide media */}
        <div
          ref={arch}
          className="arch absolute inset-x-4 top-[calc(var(--header-h)+1rem)] h-[36svh] overflow-hidden border border-line bg-surface shadow-2xl shadow-black/20 md:inset-x-auto md:bottom-[9svh] md:right-[5vw] md:top-[calc(var(--header-h)+5svh)] md:h-auto md:w-[min(38vw,560px)]"
          style={{ transform: "translate3d(0, calc(var(--p, 0) * -4svh), 0) scale(calc(1 + var(--p, 0) * 0.04))" }}
        >
          {slides.map((s, i) => (
            <div
              key={s.id}
              className={clsx("absolute inset-0 transition-[opacity,transform] duration-[1200ms] ease-out-expo", i === act ? "scale-100 opacity-100" : "pointer-events-none scale-110 opacity-0")}
              aria-hidden={i !== act}
            >
              <SlideMedia slide={s} active={i === act && onScreen} priority={i === 0} />
              <div className="absolute inset-0" style={{ background: `linear-gradient(to top, rgba(0,0,0,${0.15 + s.overlayOpacity * 0.5}), transparent 55%)` }} />
            </div>
          ))}
          {/* 3D model slides render inside the arch, so the model can never overlap the header or copy */}
          {enable3d && modelUrl && <GlazeScene state={glaze} accent={accent} modelUrl={modelUrl} active={onScreen} />}
          <span className="absolute inset-x-0 bottom-5 hidden text-center text-eyebrow text-white/80 md:block">{slide.eyebrow}</span>
        </div>

        {/* Copy */}
        <div className="container-x pointer-events-none relative flex h-full flex-col justify-end pb-24 md:justify-center md:pb-0">
          <div key={slide.id} className="pointer-events-auto max-w-[min(100%,46rem)] md:max-w-[52vw]">
            {slide.eyebrow && (
              <p className="chip rise-in" style={{ "--d": "50ms" } as React.CSSProperties}>
                {slide.eyebrow}
              </p>
            )}
            {act === 0 ? (
              <h1 className="word-in font-display text-hero mt-6" aria-label={plainText(slide.title)} style={{ "--d": "120ms" } as React.CSSProperties}>
                <SplitWords text={slide.title} />
              </h1>
            ) : (
              <h2 className="word-in font-display text-hero mt-6" aria-label={plainText(slide.title)} style={{ "--d": "120ms" } as React.CSSProperties}>
                <SplitWords text={slide.title} />
              </h2>
            )}
            {slide.subtitle && (
              <p className="rise-in mt-6 max-w-lg text-base leading-relaxed text-fg/75 md:text-lg" style={{ "--d": "380ms" } as React.CSSProperties}>
                {slide.subtitle}
              </p>
            )}
            <div className="rise-in mt-9 flex flex-wrap gap-3" style={{ "--d": "520ms" } as React.CSSProperties}>
              {slide.ctaLabel && slide.ctaHref && (
                <Magnetic>
                  <Link href={slide.ctaHref} className="btn-primary">
                    {slide.ctaLabel} <span aria-hidden>→</span>
                  </Link>
                </Magnetic>
              )}
              <Link href="/collections" className="btn-ghost glass">
                Collections
              </Link>
            </div>
          </div>
        </div>

        {/* Act rail */}
        <div className="container-x absolute inset-x-0 bottom-6 flex items-center gap-5">
          <span className="font-display text-sm tabular-nums text-fg/70">
            {String(act + 1).padStart(2, "0")}
            <span className="text-fg/30"> / {String(count).padStart(2, "0")}</span>
          </span>
          <div className="flex flex-1 gap-2 md:max-w-sm">
            {slides.map((s, i) => {
              const fill = Math.min(1, Math.max(0, progress * count - i));
              return (
                <button key={s.id} type="button" onClick={() => goTo(i)} className="relative h-6 flex-1" aria-label={`Show slide ${i + 1}: ${plainText(s.title)}`} aria-current={i === act}>
                  <span className="absolute inset-x-0 top-1/2 h-px bg-fg/20" />
                  <span className="absolute left-0 top-1/2 h-px w-full origin-left bg-primary" style={{ transform: `scaleX(${fill})` }} />
                </button>
              );
            })}
          </div>
          <span className="ml-auto hidden items-center gap-3 text-eyebrow text-fg/50 md:flex">
            <span className="relative block h-8 w-[18px] rounded-full border border-fg/30">
              <span className="absolute left-1/2 top-1.5 h-1.5 w-px -translate-x-1/2 animate-bounce bg-fg/70" />
            </span>
            Scroll
          </span>
        </div>
      </div>
    </section>
  );
}

function SlideMedia({ slide, active, priority }: { slide: PublicHeroSlide; active: boolean; priority: boolean }) {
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
  // MODEL slides show their poster inside the arch; the model itself floats in the 3D layer.
  const src = slide.mediaType === "MODEL" ? slide.posterUrl : slide.mediaUrl;
  if (!src) return <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_30%,color-mix(in_oklab,var(--primary)_30%,transparent),transparent_70%)]" />;
  return <Image src={src} alt="" fill priority={priority} sizes="(min-width: 768px) 40vw, 100vw" className="object-cover" />;
}
