import type { Metadata } from "next";
import { ArrowUpRight, Clock, Mail, MapPin, MessageCircle, Phone } from "lucide-react";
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
    { label: "Visit", icon: MapPin, value: contact.address, href: contact.mapEmbedUrl ? undefined : `https://maps.google.com/?q=${encodeURIComponent(contact.address)}` },
    { label: "Call", icon: Phone, value: contact.phone, href: contact.phone ? `tel:${contact.phone.replace(/\s+/g, "")}` : undefined },
    { label: "Email", icon: Mail, value: contact.email, href: contact.email ? `mailto:${contact.email}` : undefined },
    ...(whatsapp ? [{ label: "WhatsApp", icon: MessageCircle, value: contact.whatsapp, href: `https://wa.me/${whatsapp}` }] : []),
    { label: "Hours", icon: Clock, value: contact.hours, href: undefined },
  ].filter((c) => c.value);

  return (
    <>
      <PageHeader eyebrow="Contact" title={seo?.title || "Visit the *experience* centre"} intro={seo?.description || undefined} />
      <section className="container-x grid gap-4 sm:grid-cols-2 md:gap-5 lg:grid-cols-3">
        {cards.map((c, i) => {
          const Icon = c.icon;
          const inner = (
            <>
              <div className="flex items-center justify-between">
                <span className="grid h-12 w-12 place-items-center rounded-2xl bg-primary/10 text-primary transition-colors duration-500 group-hover:bg-primary group-hover:text-on-primary">
                  <Icon size={20} />
                </span>
                {c.href && <ArrowUpRight size={20} className="text-muted transition-transform duration-500 group-hover:rotate-45 group-hover:text-primary" />}
              </div>
              <p className="text-eyebrow mt-8 text-muted">{c.label}</p>
              <p className="font-display mt-2 whitespace-pre-line break-words text-xl leading-snug md:text-2xl">{c.value}</p>
            </>
          );
          const cls = "card group block h-full p-7 transition-all duration-500";
          return (
            <div key={c.label} data-reveal style={{ "--d": `${(i % 3) * 80}ms` } as React.CSSProperties}>
              {c.href ? (
                <a href={c.href} target={c.href.startsWith("http") ? "_blank" : undefined} rel="noopener noreferrer" className={`${cls} hover:-translate-y-1 hover:shadow-lift`}>
                  {inner}
                </a>
              ) : (
                <div className={cls}>{inner}</div>
              )}
            </div>
          );
        })}
      </section>
      <div className="container-x mt-8">
        <SocialIcons social={social} />
      </div>
      {contact.mapEmbedUrl && (
        <div className="container-x mt-12" data-reveal>
          <div className="card overflow-hidden p-2">
            <iframe
              src={contact.mapEmbedUrl}
              title="Showroom location map"
              className="h-[420px] w-full rounded-[calc(var(--radius)-6px)]"
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
            />
          </div>
        </div>
      )}
    </>
  );
}
