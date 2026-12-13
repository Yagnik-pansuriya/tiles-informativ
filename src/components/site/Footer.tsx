import Link from "next/link";
import { cacheLife } from "next/cache";
import { getCategories, getSettings } from "@/lib/data";
import { isNavEnabled, visibleNavLinks } from "@/lib/settings-schema";
import BackToTop from "./BackToTop";
import Logo from "./Logo";
import SocialIcons from "./SocialIcons";


export default async function Footer() {
  "use cache";
  cacheLife("days");
  const [{ brand, contact, social, nav }, categories] = await Promise.all([getSettings(), getCategories()]);
  // The footer follows the header menu: hidden links (e.g. Collections) are hidden here too.
  const pages = visibleNavLinks(nav).filter((l) => l.id !== "home");
  const showCollections = isNavEnabled(nav, "collections") && categories.length > 0;
  const year = new Date().getFullYear();
  const wordmark = brand.siteName.split(/\s+/)[0] ?? brand.siteName;

  return (
    <footer className="relative mt-24 overflow-hidden border-t border-line bg-surface/40">
      <div aria-hidden className="aura -top-40 left-1/3 h-96 w-96" style={{ background: "color-mix(in oklab, var(--primary) 18%, transparent)" }} />

      {/* Big CTA row */}
      <div className="container-x relative flex flex-col items-start justify-between gap-8 border-b border-line py-16 md:flex-row md:items-end md:py-24">
        <div>
          <p className="chip" data-reveal>
            Let&apos;s talk
          </p>
          <h2 className="font-display text-h1 mt-6 max-w-3xl" data-reveal>
            Planning a washroom? <span className="italic text-primary">Come and see it in person.</span>
          </h2>
        </div>
        <Link
          href="/contact"
          className="group flex h-36 w-36 shrink-0 items-center justify-center rounded-full bg-primary text-center text-sm font-semibold text-bg transition-transform duration-700 ease-out-expo hover:scale-110 md:h-44 md:w-44"
          data-reveal="scale"
        >
          <span className="transition-transform duration-500 group-hover:-rotate-12">
            Visit the
            <br />
            showroom ↗
          </span>
        </Link>
      </div>

      <div className="container-x relative grid gap-14 py-16 md:grid-cols-12">
        <div className="md:col-span-4">
          {brand.logoUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={brand.logoUrl} alt={brand.siteName} className="h-10 w-auto" />
          ) : (
            <Logo siteName={brand.siteName} />
          )}
          <p className="mt-5 max-w-sm text-sm leading-relaxed text-muted">{brand.footerText}</p>
          <div className="mt-8">
            <SocialIcons social={social} />
          </div>
        </div>
        {showCollections && (
        <div className="md:col-span-3">
          <p className="text-eyebrow text-muted">Collections</p>
          <ul className="mt-5 space-y-3 text-sm">
            {categories.map((c) => (
              <li key={c.id}>
                <Link href={`/collections/${c.slug}`} className="group inline-flex items-center text-fg/80 transition hover:text-primary">
                  <span className="h-px w-0 bg-primary transition-all duration-500 group-hover:mr-2 group-hover:w-4" />
                  {c.name}
                </Link>
              </li>
            ))}
          </ul>
        </div>
        )}
        <div className={showCollections ? "md:col-span-2" : "md:col-span-5"}>
          <p className="text-eyebrow text-muted">Explore</p>
          <ul className="mt-5 space-y-3 text-sm">
            {pages.map((p) => (
              <li key={p.href}>
                <Link href={p.href} className="group inline-flex items-center text-fg/80 transition hover:text-primary">
                  <span className="h-px w-0 bg-primary transition-all duration-500 group-hover:mr-2 group-hover:w-4" />
                  {p.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>
        <div className="md:col-span-3">
          <p className="text-eyebrow text-muted">Showroom</p>
          <address className="mt-5 space-y-3 text-sm not-italic text-fg/80">
            <p className="whitespace-pre-line">{contact.address}</p>
            <p>{contact.hours}</p>
            {contact.phone && (
              <p>
                <a href={`tel:${contact.phone.replace(/\s+/g, "")}`} className="hover:text-primary">
                  {contact.phone}
                </a>
              </p>
            )}
            {contact.email && (
              <p>
                <a href={`mailto:${contact.email}`} className="hover:text-primary">
                  {contact.email}
                </a>
              </p>
            )}
          </address>
        </div>
      </div>

      <div className="container-x relative flex flex-col gap-3 border-t border-line py-7 text-xs text-muted sm:flex-row sm:items-center sm:justify-between">
        <p>
          © {year} {brand.siteName}. All rights reserved.
        </p>
        <p className="flex items-center gap-4">
          {brand.tagline}
          <BackToTop />
        </p>
      </div>

      {/* Oversized wordmark: letters rise in one by one */}
      <p
        aria-hidden
        className="pointer-events-none relative select-none whitespace-nowrap text-center font-display leading-[0.8] text-fg/[0.06]"
        style={{ fontSize: `min(24rem, ${Math.round(150 / Math.max(4, wordmark.length))}vw)` }}
        data-reveal="words"
      >
        {wordmark.split("").map((ch, i) => (
          <span key={i} className="split-word">
            <span style={{ "--i": i } as React.CSSProperties}>{ch}</span>
          </span>
        ))}
      </p>
    </footer>
  );
}
