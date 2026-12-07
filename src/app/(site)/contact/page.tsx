import type { Metadata } from "next";
import PageHeader from "@/components/site/PageHeader";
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
    <>
      <PageHeader eyebrow="Contact" title={seo?.title || "Visit the experience centre"} intro={seo?.description || undefined} />
      <section className="container-x grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {cards.map((c, i) => {
          const inner = (
            <>
              <p className="text-eyebrow text-primary">{c.label}</p>
              <p className="mt-4 whitespace-pre-line font-display text-2xl leading-snug md:text-3xl">{c.value}</p>
            </>
          );
          return (
            <div key={c.label} data-reveal style={{ "--d": `${(i % 3) * 80}ms` } as React.CSSProperties}>
              {c.href ? (
                <a href={c.href} target={c.href.startsWith("http") ? "_blank" : undefined} rel="noopener noreferrer" className="block h-full rounded-[var(--radius)] border border-line p-8 transition hover:border-primary">
                  {inner}
                </a>
              ) : (
                <div className="h-full rounded-[var(--radius)] border border-line p-8">{inner}</div>
              )}
            </div>
          );
        })}
      </section>
      <div className="container-x mt-10">
        <SocialIcons social={social} />
      </div>
      {contact.mapEmbedUrl && (
        <div className="container-x mt-16" data-reveal>
          <iframe
            src={contact.mapEmbedUrl}
            title="Showroom location map"
            className="h-[460px] w-full rounded-[var(--radius)] border border-line grayscale"
            loading="lazy"
            referrerPolicy="no-referrer-when-downgrade"
          />
        </div>
      )}
    </>
  );
}
