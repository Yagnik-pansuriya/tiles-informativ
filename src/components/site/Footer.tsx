import Link from "next/link";
import { cacheLife } from "next/cache";
import { getCategories, getSettings } from "@/lib/data";
import { plainText } from "@/lib/emphasis";
import { isNavEnabled, parseLinkLines, visibleNavLinks } from "@/lib/settings-schema";
import BackToTop from "./BackToTop";
import Logo from "./Logo";
import { SplitWords } from "./SplitHeading";
import SocialIcons from "./SocialIcons";

export default async function Footer() {
  "use cache";
  cacheLife("days");
  const [{ brand, contact, social, nav, footer }, categories] = await Promise.all([getSettings(), getCategories()]);
  // By default "Explore" follows the header menu (hidden links stay hidden); admin can list its own links instead.
  const pages = footer.exploreLinks.trim() ? parseLinkLines(footer.exploreLinks) : visibleNavLinks(nav).filter((l) => l.id !== "home");
  const showCollections = footer.showCollections && isNavEnabled(nav, "collections") && categories.length > 0;
  const columns = [
    ...(showCollections ? [{ title: footer.collectionsTitle, links: categories.map((c) => ({ label: c.name, href: `/collections/${c.slug}` })) }] : []),
    ...(footer.showExplore && pages.length ? [{ title: footer.exploreTitle, links: pages }] : []),
    ...footer.columns.map((c) => ({ title: c.title, links: parseLinkLines(c.links) })).filter((c) => c.links.length),
  ];
  const whatsapp = contact.whatsapp.replace(/[^\d]/g, "");
  const showContact =
    footer.showContact &&
    ((footer.showAddress && contact.address) || (footer.showHours && contact.hours) || (footer.showPhone && contact.phone) || (footer.showEmail && contact.email) || (footer.showWhatsapp && whatsapp));
  const year = new Date().getFullYear();
  const copyright = footer.copyright.replaceAll("{year}", String(year)).replaceAll("{siteName}", brand.siteName);
  const wordmark = footer.wordmark || (brand.siteName.split(/\s+/)[0] ?? brand.siteName);

  return (
    <footer className="relative mt-24 overflow-hidden border-t border-line bg-surface/40">
      <div aria-hidden className="aura -top-40 left-1/3 h-96 w-96" style={{ background: "color-mix(in oklab, var(--primary) 18%, transparent)" }} />

      {/* Big CTA row */}
      {footer.showCta && (footer.ctaTitle || footer.ctaButtonLabel) && (
        <div className="container-x relative flex flex-col items-start justify-between gap-8 border-b border-line py-16 md:flex-row md:items-end md:py-24">
          <div>
            {footer.ctaEyebrow && (
              <p className="chip" data-reveal>
                {footer.ctaEyebrow}
              </p>
            )}
            {footer.ctaTitle && (
              <h2 className="font-display text-h1 mt-6 max-w-3xl" data-reveal="words" aria-label={plainText(footer.ctaTitle)}>
                <SplitWords text={footer.ctaTitle} />
              </h2>
            )}
          </div>
          {footer.ctaButtonLabel && footer.ctaButtonHref && (
            <Link
              href={footer.ctaButtonHref}
              className="group flex h-36 w-36 shrink-0 items-center justify-center rounded-full bg-primary p-4 text-center text-sm font-semibold text-bg transition-transform duration-700 ease-out-expo hover:scale-110 md:h-44 md:w-44"
              data-reveal="scale"
            >
              <span className="max-w-[6.5rem] transition-transform duration-500 group-hover:-rotate-12">{footer.ctaButtonLabel}</span>
            </Link>
          )}
        </div>
      )}

      {(footer.showBrand || columns.length > 0 || showContact) && (
        <div className="container-x relative grid gap-14 py-16 md:grid-cols-12">
          {footer.showBrand && (
            <div className="md:col-span-4">
              {brand.logoUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={brand.logoUrl} alt={brand.siteName} className="h-10 w-auto" />
              ) : (
                <Logo siteName={brand.siteName} />
              )}
              {brand.footerText && <p className="mt-5 max-w-sm text-sm leading-relaxed text-muted">{brand.footerText}</p>}
              {footer.showSocial && (
                <div className="mt-8">
                  <SocialIcons social={social} />
                </div>
              )}
            </div>
          )}
          <div className={`grid gap-10 [grid-template-columns:repeat(auto-fit,minmax(10rem,1fr))] ${footer.showBrand ? "md:col-span-8" : "md:col-span-12"}`}>
            {columns.map((col, i) => (
              <div key={col.title + i}>
                {col.title && <p className="text-eyebrow text-muted">{col.title}</p>}
                <ul className="mt-5 space-y-3 text-sm">
                  {col.links.map((l, j) => {
                    const external = /^(https?:|mailto:|tel:)/.test(l.href);
                    const cls = "group inline-flex items-center text-fg/80 transition hover:text-primary";
                    const inner = (
                      <>
                        <span className="h-px w-0 bg-primary transition-all duration-500 group-hover:mr-2 group-hover:w-4" />
                        {l.label}
                      </>
                    );
                    return (
                      <li key={l.href + j}>
                        {external ? (
                          <a href={l.href} className={cls} target={l.href.startsWith("http") ? "_blank" : undefined} rel="noopener noreferrer">
                            {inner}
                          </a>
                        ) : (
                          <Link href={l.href} className={cls}>
                            {inner}
                          </Link>
                        )}
                      </li>
                    );
                  })}
                </ul>
              </div>
            ))}
            {showContact && (
              <div>
                {footer.contactTitle && <p className="text-eyebrow text-muted">{footer.contactTitle}</p>}
                <address className="mt-5 space-y-3 text-sm not-italic text-fg/80 wrap-anywhere">
                  {footer.showAddress && contact.address && <p className="whitespace-pre-line">{contact.address}</p>}
                  {footer.showHours && contact.hours && <p>{contact.hours}</p>}
                  {footer.showPhone && contact.phone && (
                    <p>
                      <a href={`tel:${contact.phone.replace(/\s+/g, "")}`} className="hover:text-primary">
                        {contact.phone}
                      </a>
                    </p>
                  )}
                  {footer.showWhatsapp && whatsapp && (
                    <p>
                      <a href={`https://wa.me/${whatsapp}`} target="_blank" rel="noopener noreferrer" className="hover:text-primary">
                        WhatsApp {contact.whatsapp}
                      </a>
                    </p>
                  )}
                  {footer.showEmail && contact.email && (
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
        </div>
      )}

      {footer.showBottomBar && (
        <div className="container-x relative flex flex-col gap-3 border-t border-line py-7 text-xs text-muted sm:flex-row sm:items-center sm:justify-between">
          <p>{copyright}</p>
          <p className="flex items-center gap-4">
            {footer.showTagline && brand.tagline}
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
