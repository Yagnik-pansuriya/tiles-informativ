"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense, useEffect, useRef, useState } from "react";
import clsx from "clsx";
import { ArrowUpRight, Mail, Phone } from "lucide-react";

const NAV = [
  { href: "/", label: "Home" },
  { href: "/products", label: "Products" },
  { href: "/collections", label: "Collections" },
  { href: "/about", label: "About" },
  { href: "/contact", label: "Contact" },
];

type HeaderProps = { siteName: string; logoUrl: string; phone: string; email: string };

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

export function BrandMark({ className = "" }: { className?: string }) {
  // Droplet in a ring: water + ceramic.
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden>
      <circle cx="16" cy="16" r="15" fill="var(--primary)" />
      <path d="M16 7.5c-3.6 4.6-5.6 7.9-5.6 10.6a5.6 5.6 0 0 0 11.2 0c0-2.7-2-6-5.6-10.6Z" fill="var(--on-primary)" />
      <path d="M13.6 18.6a2.6 2.6 0 0 0 2.4 2.5" stroke="var(--primary)" strokeWidth="1.4" fill="none" strokeLinecap="round" />
    </svg>
  );
}

function HeaderView({ siteName, logoUrl, phone, email, pathname }: HeaderProps & { pathname: string | null }) {
  const [scrolled, setScrolled] = useState(false);
  const [hidden, setHidden] = useState(false);
  const [open, setOpen] = useState(false);
  const bar = useRef<HTMLDivElement>(null);
  const navRef = useRef<HTMLElement>(null);
  const [pill, setPill] = useState<{ left: number; width: number } | null>(null);

  useEffect(() => {
    let last = window.scrollY;
    const onScroll = () => {
      const y = window.scrollY;
      setScrolled(y > 24);
      setHidden(y > 320 && y > last + 2);
      if (y < last - 2) setHidden(false);
      last = y;
      const max = document.documentElement.scrollHeight - window.innerHeight;
      if (bar.current) bar.current.style.transform = `scaleX(${max > 0 ? y / max : 0})`;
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

  // Hover highlight that slides between links.
  const movePill = (el: HTMLElement | null) => {
    if (!el || !navRef.current) return setPill(null);
    setPill({ left: el.offsetLeft, width: el.offsetWidth });
  };

  return (
    <>
      <div className="fixed inset-x-0 top-0 z-[55] h-[2px] origin-left bg-primary" ref={bar} style={{ transform: "scaleX(0)" }} aria-hidden />
      <header
        className={clsx(
          "fixed inset-x-0 top-0 z-50 px-3 pt-3 transition-transform duration-700 ease-out-expo md:px-5 md:pt-4",
          hidden && !open ? "-translate-y-[130%]" : "translate-y-0",
        )}
      >
        <div
          className={clsx(
            "mx-auto flex h-16 max-w-[1320px] items-center justify-between rounded-full pl-5 pr-2 transition-all duration-500 md:pl-6",
            open ? "bg-transparent" : "glass",
            scrolled && !open && "shadow-[var(--shadow-lg)]",
          )}
        >
          <Link href="/" className="relative z-10 flex items-center gap-2.5" aria-label={`${siteName} home`}>
            {logoUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={logoUrl} alt={siteName} className="h-8 w-auto" />
            ) : (
              <>
                <BrandMark className="h-8 w-8 transition-transform duration-700 ease-out-expo hover:rotate-[360deg]" />
                <span className="font-display text-lg font-semibold tracking-[0.08em]">{siteName}</span>
              </>
            )}
          </Link>

          <nav ref={navRef} className="relative hidden items-center lg:flex" aria-label="Main" onMouseLeave={() => movePill(null)}>
            <span
              aria-hidden
              className="absolute top-1/2 h-10 -translate-y-1/2 rounded-full bg-fg/[0.06] transition-all duration-500 ease-out-expo"
              style={{ left: pill?.left ?? 0, width: pill?.width ?? 0, opacity: pill ? 1 : 0 }}
            />
            {NAV.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onMouseEnter={(e) => movePill(e.currentTarget)}
                className={clsx(
                  "relative rounded-full px-4 py-2.5 text-[0.875rem] font-medium transition-colors",
                  isActive(item.href) ? "text-fg" : "text-fg/60 hover:text-fg",
                )}
              >
                {item.label}
                {isActive(item.href) && <span className="absolute bottom-1 left-1/2 h-1 w-1 -translate-x-1/2 rounded-full bg-primary" />}
              </Link>
            ))}
          </nav>

          <div className="relative z-10 flex items-center gap-2">
            <Link href="/contact" className="btn-primary hidden min-h-12! sm:inline-flex">
              Visit showroom
              <span className="btn-icon">
                <ArrowUpRight size={16} />
              </span>
            </Link>
            <button
              type="button"
              onClick={() => setOpen((o) => !o)}
              className={clsx(
                "flex h-12 w-12 items-center justify-center rounded-full transition-colors lg:hidden",
                open ? "bg-fg text-bg" : "bg-fg/[0.06] text-fg",
              )}
              aria-label={open ? "Close menu" : "Open menu"}
              aria-expanded={open}
            >
              <span className="relative block h-3 w-5">
                <span className={clsx("absolute left-0 h-0.5 w-5 rounded-full bg-current transition-all duration-500 ease-out-expo", open ? "top-[5px] rotate-45" : "top-0")} />
                <span className={clsx("absolute left-0 h-0.5 rounded-full bg-current transition-all duration-500 ease-out-expo", open ? "top-[5px] w-5 -rotate-45" : "top-[10px] w-3")} />
              </span>
            </button>
          </div>
        </div>
      </header>

      {/* Mobile menu: circular reveal from the menu button */}
      <div
        className={clsx(
          "fixed inset-0 z-40 overflow-y-auto bg-bg transition-[clip-path] duration-[900ms] ease-out-expo lg:hidden",
          open ? "[clip-path:circle(150%_at_calc(100%-2.5rem)_2.5rem)]" : "pointer-events-none [clip-path:circle(0%_at_calc(100%-2.5rem)_2.5rem)]",
        )}
        aria-hidden={!open}
      >
        <div className="blob left-[-20%] top-[10%] h-72 w-72 bg-primary/30" />
        <div className="blob bottom-[5%] right-[-15%] h-72 w-72 bg-accent/30" />
        <div className="container-x relative flex min-h-full flex-col pb-10 pt-28">
          <nav className="flex flex-col" aria-label="Mobile">
            {NAV.map((item, i) => (
              <Link
                key={item.href}
                href={item.href}
                tabIndex={open ? 0 : -1}
                className={clsx(
                  "group flex items-baseline justify-between border-b border-line py-4 transition-all duration-700 ease-out-expo",
                  open ? "translate-y-0 opacity-100" : "translate-y-10 opacity-0",
                )}
                style={{ transitionDelay: open ? `${150 + i * 70}ms` : "0ms" }}
              >
                <span className={clsx("font-display text-[2.6rem] leading-none sm:text-6xl", isActive(item.href) ? "text-primary" : "text-fg")}>
                  {item.label}
                </span>
                <span className="text-xs tabular-nums text-muted">{String(i + 1).padStart(2, "0")}</span>
              </Link>
            ))}
          </nav>
          <div
            className={clsx("mt-auto space-y-3 pt-10 text-sm transition-all duration-700", open ? "opacity-100" : "opacity-0")}
            style={{ transitionDelay: open ? "550ms" : "0ms" }}
          >
            {phone && (
              <a href={`tel:${phone.replace(/\s+/g, "")}`} tabIndex={open ? 0 : -1} className="flex items-center gap-3 text-fg/80">
                <Phone size={16} className="text-primary" /> {phone}
              </a>
            )}
            {email && (
              <a href={`mailto:${email}`} tabIndex={open ? 0 : -1} className="flex items-center gap-3 text-fg/80">
                <Mail size={16} className="text-primary" /> {email}
              </a>
            )}
            <Link href="/contact" tabIndex={open ? 0 : -1} className="btn-primary mt-4 w-full">
              Visit showroom
              <span className="btn-icon">
                <ArrowUpRight size={16} />
              </span>
            </Link>
          </div>
        </div>
      </div>
    </>
  );
}
