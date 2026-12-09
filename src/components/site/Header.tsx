"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import clsx from "clsx";
import Logo from "./Logo";

const NAV = [
  { href: "/", label: "Home" },
  { href: "/products", label: "Products" },
  { href: "/collections", label: "Collections" },
  { href: "/about", label: "About" },
  { href: "/contact", label: "Contact" },
];

type HeaderProps = { siteName: string; logoUrl: string };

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

function HeaderView({ siteName, logoUrl, pathname }: HeaderProps & { pathname: string | null }) {
  const [scrolled, setScrolled] = useState(false);
  const [hidden, setHidden] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    let last = window.scrollY;
    const onScroll = () => {
      const y = window.scrollY;
      setScrolled(y > 24);
      setHidden(y > 240 && y > last + 2);
      if (y < last - 2) setHidden(false);
      last = y;
    };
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
  }, [open]);

  const isActive = (href: string) => pathname !== null && (href === "/" ? pathname === "/" : pathname.startsWith(href));

  return (
    <>
      <header
        className={clsx(
          "fixed inset-x-0 top-0 z-50 transition-all duration-500 ease-out-expo",
          hidden && !open ? "-translate-y-full" : "translate-y-0",
          // Solid bar at the top of the page so text/video behind it never shows through.
          !scrolled || open ? "border-b border-line bg-bg/95 backdrop-blur-xl" : "",
        )}
      >
        <div
          className={clsx(
            "container-x flex h-[var(--header-h)] items-center justify-between transition-all duration-500",
            scrolled && !open &&
              "mt-2 h-16 rounded-full border border-line bg-surface/95 shadow-lg shadow-black/30 backdrop-blur-xl md:mt-3 md:max-w-[min(1200px,calc(100%-2rem))]",
          )}
        >
          <Link href="/" className="relative z-10 flex items-center gap-3" aria-label={`${siteName} home`}>
            {logoUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={logoUrl} alt={siteName} className="h-8 w-auto" />
            ) : (
              <Logo siteName={siteName} />
            )}
          </Link>

          <nav className="hidden items-center gap-1 lg:flex" aria-label="Main">
            {NAV.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className={clsx(
                  "relative rounded-full px-4 py-2 text-sm transition-colors",
                  isActive(item.href) ? "text-fg" : "text-fg/60 hover:text-fg",
                )}
              >
                {item.label}
                {isActive(item.href) && <span className="absolute inset-x-4 -bottom-0.5 h-px bg-primary" />}
              </Link>
            ))}
          </nav>

          <div className="relative z-10 flex items-center gap-3">
            <Link href="/contact" className="btn-primary hidden !py-2.5 sm:inline-flex">
              Visit showroom
            </Link>
            <button
              type="button"
              onClick={() => setOpen((o) => !o)}
              className="flex h-11 w-11 items-center justify-center rounded-full border border-line lg:hidden"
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

      {/* Mobile menu */}
      <div
        className={clsx(
          "fixed inset-0 z-40 bg-bg transition-[clip-path] duration-700 ease-out-expo lg:hidden",
          open ? "[clip-path:inset(0_0_0_0)]" : "pointer-events-none [clip-path:inset(0_0_100%_0)]",
        )}
        aria-hidden={!open}
      >
        <nav className="container-x flex h-full flex-col justify-center gap-2" aria-label="Mobile">
          {NAV.map((item, i) => (
            <Link
              key={item.href}
              href={item.href}
              tabIndex={open ? 0 : -1}
              className={clsx(
                "font-display text-5xl transition-all duration-700 ease-out-expo sm:text-6xl",
                open ? "translate-y-0 opacity-100" : "translate-y-8 opacity-0",
                isActive(item.href) ? "text-primary" : "text-fg",
              )}
              style={{ transitionDelay: open ? `${120 + i * 60}ms` : "0ms" }}
            >
              {item.label}
            </Link>
          ))}
        </nav>
      </div>
    </>
  );
}
