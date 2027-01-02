"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import clsx from "clsx";
import Logo from "./Logo";
import Magnetic from "./Magnetic";

export type NavLink = { href: string; label: string };

type HeaderProps = {
  siteName: string;
  logoUrl: string;
  // Menu links the admin has switched on (Admin → Header menu), in order.
  links: NavLink[];
  cta: (NavLink & { target?: string; rel?: string }) | null;
};

// usePathname() is URL data under Cache Components, so it must render inside <Suspense>.
// The fallback is the same header without the active-link highlight.
export default function Header(props: HeaderProps) {
  return (
    <Suspense fallback={<HeaderView {...props} pathname={null} />}>
      <HeaderWithPath {...props} />
    </Suspense>
  );
}

function HeaderWithPath(props: HeaderProps) {
  return <HeaderView {...props} pathname={usePathname()} />;
}

function HeaderView({ siteName, logoUrl, links, cta, pathname }: HeaderProps & { pathname: string | null }) {
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Close the menu when the route changes (state reset during render, no effect needed).
  const [lastPath, setLastPath] = useState(pathname);
  if (lastPath !== pathname) {
    setLastPath(pathname);
    setOpen(false);
  }
  useEffect(() => {
    document.documentElement.style.overflow = open ? "hidden" : "";
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  const isActive = (href: string) => pathname !== null && (href === "/" ? pathname === "/" : pathname.startsWith(href));
  const logo = logoUrl ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={logoUrl} alt={siteName} className="h-8 w-auto" />
  ) : (
    <Logo siteName={siteName} />
  );

  return (
    <>
      <header className="fixed inset-x-0 top-0 z-50 px-3 pt-3 md:px-5 md:pt-4" style={{ viewTransitionName: "site-header" }}>
        <div
          className={clsx(
            "mx-auto flex h-16 max-w-[1440px] items-center justify-between rounded-full border px-3 pl-5 transition-all duration-700 ease-out-expo md:h-[68px]",
            scrolled || open
              ? "border-line bg-bg/75 shadow-[0_20px_60px_-30px_rgba(0,0,0,0.45)] backdrop-blur-2xl md:max-w-[1180px]"
              : "border-transparent bg-transparent",
          )}
        >
          <Link href="/" className="relative z-10 flex items-center gap-3" aria-label={`${siteName} home`}>
            {logo}
          </Link>

          {links.length > 0 && (
          <nav className="hidden items-center rounded-full border border-line bg-surface/40 p-1 backdrop-blur-md lg:flex" aria-label="Main">
            {links.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className={clsx(
                  "relative rounded-full px-4 py-2 text-sm transition-colors duration-300",
                  isActive(item.href) ? "bg-fg text-bg" : "text-fg/70 hover:bg-fg/[0.07] hover:text-fg",
                )}
              >
                {item.label}
              </Link>
            ))}
          </nav>
          )}

          <div className="relative z-10 flex items-center gap-2">
            {/* Magnetic sets its own display, so the breakpoint lives on a wrapper. */}
            {cta && (
              <span className="hidden sm:block">
                <Magnetic>
                  <Link href={cta.href} target={cta.target} rel={cta.rel} className="btn-primary !py-2.5">
                    {cta.label}
                  </Link>
                </Magnetic>
              </span>
            )}
            <button
              type="button"
              onClick={() => setOpen((o) => !o)}
              className="flex h-11 w-11 items-center justify-center rounded-full border border-line bg-surface/50 lg:hidden"
              aria-label={open ? "Close menu" : "Open menu"}
              aria-expanded={open}
            >
              <span className="relative block h-3 w-5">
                <span className={clsx("absolute left-0 h-px w-5 bg-fg transition-all duration-300", open ? "top-1.5 rotate-45" : "top-0")} />
                <span className={clsx("absolute left-0 h-px w-5 bg-fg transition-all duration-300", open ? "top-1.5 -rotate-45" : "top-3")} />
              </span>
            </button>
          </div>
        </div>
      </header>

      {/* Mobile menu: a circle that grows out of the menu button */}
      <div
        className={clsx(
          "fixed inset-0 z-40 bg-bg transition-[clip-path] duration-[900ms] ease-out-expo lg:hidden",
          open ? "[clip-path:circle(150%_at_calc(100%-2.5rem)_2.5rem)]" : "pointer-events-none [clip-path:circle(0%_at_calc(100%-2.5rem)_2.5rem)]",
        )}
        aria-hidden={!open}
      >
        <div aria-hidden className="aura -right-20 top-1/3 h-80 w-80" style={{ background: "color-mix(in oklab, var(--primary) 30%, transparent)" }} />
        <nav className="container-x relative flex h-full flex-col justify-center gap-1" aria-label="Mobile">
          {links.map((item, i) => (
            <Link
              key={item.href}
              href={item.href}
              tabIndex={open ? 0 : -1}
              className={clsx(
                "flex items-baseline gap-4 font-display text-5xl transition-all duration-700 ease-out-expo sm:text-6xl",
                open ? "translate-y-0 opacity-100" : "translate-y-10 opacity-0",
                isActive(item.href) ? "text-primary" : "text-fg",
              )}
              style={{ transitionDelay: open ? `${150 + i * 70}ms` : "0ms" }}
            >
              <span className="font-sans text-xs tabular-nums text-muted">{String(i + 1).padStart(2, "0")}</span>
              {item.label}
            </Link>
          ))}
          {cta && (
            <Link
              href={cta.href}
              target={cta.target}
              rel={cta.rel}
              tabIndex={open ? 0 : -1}
              className={clsx("btn-primary mt-10 self-start transition-all duration-700", open ? "opacity-100" : "opacity-0")}
              style={{ transitionDelay: open ? `${150 + links.length * 70}ms` : "0ms" }}
            >
              {cta.label} →
            </Link>
          )}
        </nav>
      </div>
    </>
  );
}
