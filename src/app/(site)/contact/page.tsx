import type { Metadata } from "next";
import PageHeader from "@/components/site/PageHeader";
import PageTransition from "@/components/site/PageTransition";
import SocialIcons from "@/components/site/SocialIcons";
import { getPageSeo, getSettings } from "@/lib/data";
import { mapEmbedSrc, mapOpenHref } from "@/lib/map-embed";
import { buildMetadata } from "@/lib/seo";

export async function generateMetadata(): Promise<Metadata> {
  const [settings, seo] = await Promise.all([getSettings(), getPageSeo("/contact")]);
  return buildMetadata(settings, {
    title: seo?.title || "Contact",
    description: seo?.description,
    keywords: seo?.keywords,
    image: seo?.ogImage,
    noIndex: seo?.noIndex,
    path: "/contact",
  });
}

export default async function ContactPage() {
  const [{ contact, social }, seo] = await Promise.all([getSettings(), getPageSeo("/contact")]);
  const whatsapp = contact.whatsapp.replace(/[^\d]/g, "");
  const mapSrc = mapEmbedSrc(contact.mapEmbedUrl, contact.address);
  const cards = [
    { label: "Visit", value: contact.address, href: mapOpenHref(contact.mapEmbedUrl, contact.address) },
    { label: "Call", value: contact.phone, href: contact.phone ? `tel:${contact.phone.replace(/\s+/g, "")}` : undefined },
    { label: "Email", value: contact.email, href: contact.email ? `mailto:${contact.email}` : undefined },
    ...(whatsapp ? [{ label: "WhatsApp", value: contact.whatsapp, href: `https://wa.me/${whatsapp}` }] : []),
    { label: "Hours", value: contact.hours, href: undefined },
  ].filter((c) => c.value);

  return (
    <PageTransition>
      <PageHeader eyebrow="Contact" title={seo?.title || "Visit the experience centre"} intro={seo?.description || undefined} />
      <section className="container-x grid gap-3 sm:grid-cols-2 lg:grid-cols-3 lg:gap-4">
        {cards.map((c, i) => {
          const inner = (
            <>
              <div className="flex items-center justify-between">
                <p className="text-eyebrow text-primary">{c.label}</p>
                {c.href && (
                  <span className="flex shrink-0 h-10 w-10 -rotate-45 items-center justify-center rounded-full border border-line transition-all duration-500 group-hover:rotate-0 group-hover:border-primary group-hover:bg-primary group-hover:text-bg">
                    →
                  </span>
                )}
              </div>
              {/* Long values (emails, links) wrap instead of running out of the card. */}
              <p
                className={`mt-10 whitespace-pre-line font-display leading-snug [overflow-wrap:anywhere] ${
                  c.label === "Email" ? "text-xl md:text-2xl" : "text-2xl md:text-3xl"
                }`}
              >
                {c.value}
              </p>
            </>
          );
          const card = "spotlight group block h-full overflow-hidden rounded-[var(--radius)] border border-line bg-surface/50 p-8 transition-colors duration-500";
          return (
            <div key={c.label} data-reveal="tile" style={{ "--d": `${(i % 3) * 100}ms` } as React.CSSProperties}>
              {c.href ? (
                <a href={c.href} target={c.href.startsWith("http") ? "_blank" : undefined} rel="noopener noreferrer" className={`${card} hover:border-primary`}>
                  {inner}
                </a>
              ) : (
                <div className={card}>{inner}</div>
              )}
            </div>
          );
        })}
      </section>
      <div className="container-x mt-10">
        <SocialIcons social={social} />
      </div>
      {mapSrc && (
        <div className="container-x mt-16" data-reveal="clip">
          <div className="overflow-hidden rounded-[var(--radius)] border border-line bg-surface">
            <iframe
              src={mapSrc}
              title="Showroom location map"
              className="block h-[360px] w-full md:h-[460px]"
              loading="lazy"
              allowFullScreen
              referrerPolicy="no-referrer-when-downgrade"
            />
          </div>
          <a
            href={mapOpenHref(contact.mapEmbedUrl, contact.address)}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-4 inline-flex text-sm text-muted transition hover:text-primary"
          >
            Open in Google Maps ↗
          </a>
        </div>
      )}
    </PageTransition>
  );
}
