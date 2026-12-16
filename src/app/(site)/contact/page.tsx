import type { Metadata } from "next";
import PageHeader from "@/components/site/PageHeader";
import PageTransition from "@/components/site/PageTransition";
import SocialIcons from "@/components/site/SocialIcons";
import { getPageSeo, getSettings } from "@/lib/data";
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
  const cards = [
    { label: "Visit", value: contact.address, href: contact.mapEmbedUrl ? undefined : `https://maps.google.com/?q=${encodeURIComponent(contact.address)}` },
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
                  <span className="flex h-10 w-10 -rotate-45 items-center justify-center rounded-full border border-line transition-all duration-500 group-hover:rotate-0 group-hover:border-primary group-hover:bg-primary group-hover:text-bg">
                    →
                  </span>
                )}
              </div>
              {c.label === "Email" ? (
                // Long addresses: smaller type, and wrap at the "@" rather than spilling out of the card.
                <p className="mt-10 font-display text-xl leading-snug wrap-anywhere md:text-2xl">
                  {c.value.split("@")[0]}
                  <wbr />@{c.value.split("@").slice(1).join("@")}
                </p>
              ) : (
                <p className="mt-10 whitespace-pre-line font-display text-2xl leading-snug wrap-anywhere md:text-3xl">{c.value}</p>
              )}
            </>
          );
          const card = "spotlight group block h-full overflow-hidden rounded-[var(--radius)] border border-line bg-surface/50 p-8 transition-colors duration-500";
          return (
            <div key={c.label} className="min-w-0" data-reveal="tile" style={{ "--d": `${(i % 3) * 100}ms` } as React.CSSProperties}>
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
      {contact.mapEmbedUrl && (
        <div className="container-x mt-16" data-reveal="clip">
          <div>
            <iframe
              src={contact.mapEmbedUrl}
              title="Showroom location map"
              className="h-[460px] w-full rounded-[var(--radius)] border border-line grayscale transition duration-700 hover:grayscale-0"
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
            />
          </div>
        </div>
      )}
    </PageTransition>
  );
}
