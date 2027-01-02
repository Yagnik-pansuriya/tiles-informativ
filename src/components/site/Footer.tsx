import Link from "next/link";
import { cacheLife } from "next/cache";
import { getCategories, getSettings } from "@/lib/data";
import { parseEmphasis } from "@/lib/emphasis";
import { showroomLink } from "@/lib/map-embed";
import { isNavEnabled, visibleNavLinks } from "@/lib/settings-schema";
import BackToTop from "./BackToTop";
import Logo from "./Logo";
import SocialIcons from "./SocialIcons";

// Every text, column and toggle here is set in Admin → Footer.
const COLS = ["", "lg:grid-cols-1", "sm:grid-cols-2", "sm:grid-cols-2 lg:grid-cols-3", "sm:grid-cols-2 lg:grid-cols-4"];
const isExternal = (href: string) => /^(https?:|mailto:|tel:|\/\/)/i.test(href);

function FooterLink({ href, children }: { href: string; children: React.ReactNode }) {
  const cls = "group inline-flex items-center text-fg/80 transition hover:text-primary";
  const line = <span className="h-px w-0 bg-primary transition-all duration-500 group-hover:mr-2 group-hover:w-4" />;
  return isExternal(href) ? (
    <a href={href} className={cls} target={href.startsWith("http") || href.startsWith("//") ? "_blank" : undefined} rel="noopener noreferrer">
      {line}
      {children}
    </a>
  ) : (
    <Link href={href} className={cls}>
      {line}
      {children}
    </Link>
  );
}

export default async function Footer() {
  "use cache";
  cacheLife("days");
  const [{ brand, contact, social, nav, footer }, categories] = await Promise.all([getSettings(), getCategories()]);
  // The "Explore" list follows the header menu: hidden links (e.g. Collections) are hidden here too.
  const pages = footer.showExplore ? visibleNavLinks(nav).filter((l) => l.id !== "home") : [];
  const showCollections = footer.showCollections && isNavEnabled(nav, "collections") && categories.length > 0;
  const links = footer.links.filter((l) => l.label && l.href);
  const showContact = footer.showContact && !!(contact.address || contact.hours || contact.phone || contact.email);
  const columns = [showCollections, pages.length > 0, links.length > 0, showContact].filter(Boolean).length;
  const year = new Date().getFullYear();
  // {year} / {site} / {tagline} placeholders in the admin texts.
  const fill = (t: string) => t.replace(/\{year\}/g, String(year)).replace(/\{site\}/g, brand.siteName).replace(/\{tagline\}/g, brand.tagline);
  const copyright = fill(footer.copyright);
  const bottomText = fill(footer.bottomText);
  const wordmark = footer.wordmark || (brand.siteName.split(/\s+/)[0] ?? brand.siteName);
  const ctaWords = parseEmphasis(footer.ctaTitle);

  return (
    <footer className="relative mt-24 overflow-hidden border-t border-line bg-surface/40">
      <div aria-hidden className="aura -top-40 left-1/3 h-96 w-96" style={{ background: "color-mix(in oklab, var(--primary) 18%, transparent)" }} />

      {/* Big CTA row */}
      {footer.showCta && (footer.ctaTitle || footer.ctaLabel) && (
        <div className="container-x relative flex flex-col items-start justify-between gap-8 border-b border-line py-16 md:flex-row md:items-end md:py-24">
          <div>
            {footer.ctaEyebrow && (
              <p className="chip" data-reveal>
                {footer.ctaEyebrow}
              </p>
            )}
            {footer.ctaTitle && (
              <h2 className="font-display text-h1 mt-6 max-w-3xl" data-reveal>
                {ctaWords.map((w, i) => (
                  <span key={i} className={w.em ? "italic text-primary" : undefined}>
                    {w.text}
                    {i < ctaWords.length - 1 ? " " : ""}
                  </span>
                ))}
              </h2>
            )}
          </div>
          {footer.ctaLabel && footer.ctaHref && (
            <Link
              {...showroomLink(footer, contact)}
              className="group flex h-36 w-36 shrink-0 items-center justify-center rounded-full bg-primary p-5 text-center text-sm font-semibold text-bg transition-transform duration-700 ease-out-expo hover:scale-110 md:h-44 md:w-44"
              data-reveal="scale"
            >
              <span className="transition-transform duration-500 group-hover:-rotate-12">{footer.ctaLabel}</span>
            </Link>
          )}
        </div>
      )}

      <div className="container-x relative grid gap-14 py-16 md:grid-cols-12">
        <div className={columns ? "md:col-span-4" : "md:col-span-12"}>
          {brand.logoUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={brand.logoUrl} alt={brand.siteName} className="h-10 w-auto" />
          ) : (
            <Logo siteName={brand.siteName} />
          )}
          {brand.footerText && <p className="mt-5 max-w-sm whitespace-pre-line text-sm leading-relaxed text-muted">{brand.footerText}</p>}
          {footer.showSocial && (
            <div className="mt-8">
              <SocialIcons social={social} />
            </div>
          )}
        </div>
        {columns > 0 && (
          <div className={`grid gap-12 md:col-span-8 ${COLS[columns]}`}>
            {showCollections && (
              <div>
                <p className="text-eyebrow text-muted">{footer.collectionsTitle}</p>
                <ul className="mt-5 space-y-3 text-sm">
                  {categories.map((c) => (
                    <li key={c.id}>
                      <FooterLink href={`/collections/${c.slug}`}>{c.name}</FooterLink>
                    </li>
                  ))}
                </ul>
              </div>
            )}
            {pages.length > 0 && (
              <div>
                <p className="text-eyebrow text-muted">{footer.exploreTitle}</p>
                <ul className="mt-5 space-y-3 text-sm">
                  {pages.map((p) => (
                    <li key={p.href}>
                      <FooterLink href={p.href}>{p.label}</FooterLink>
                    </li>
                  ))}
                </ul>
              </div>
            )}
            {links.length > 0 && (
              <div>
                <p className="text-eyebrow text-muted">{footer.linksTitle}</p>
                <ul className="mt-5 space-y-3 text-sm">
                  {links.map((l, i) => (
                    <li key={l.href + i}>
                      <FooterLink href={l.href}>{l.label}</FooterLink>
                    </li>
                  ))}
                </ul>
              </div>
            )}
            {showContact && (
              <div className="min-w-0">
                <p className="text-eyebrow text-muted">{footer.contactTitle}</p>
                <address className="mt-5 space-y-3 text-sm not-italic text-fg/80 [overflow-wrap:anywhere]">
                  {contact.address && <p className="whitespace-pre-line">{contact.address}</p>}
                  {contact.hours && <p>{contact.hours}</p>}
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
            )}
          </div>
        )}
      </div>

      {(copyright || bottomText || footer.showBackToTop) && (
        <div className="container-x relative flex flex-col gap-3 border-t border-line py-7 text-xs text-muted sm:flex-row sm:items-center sm:justify-between">
          <p>{copyright}</p>
          <p className="flex items-center gap-4">
            {bottomText}
            {footer.showBackToTop && <BackToTop />}
          </p>
        </div>
      )}

      {/* Oversized wordmark: letters rise in one by one */}
      {footer.showWordmark && wordmark && (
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
      )}
    </footer>
  );
}
