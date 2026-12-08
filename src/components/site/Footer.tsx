import Link from "next/link";
import { cacheLife } from "next/cache";
import { ArrowUpRight, Clock, Mail, MapPin, Phone } from "lucide-react";
import { getCategories, getSettings } from "@/lib/data";
import { BrandMark } from "./Header";
import SocialIcons from "./SocialIcons";

const EXPLORE = [
  { href: "/products", label: "All products" },
  { href: "/collections", label: "Collections" },
  { href: "/about", label: "Our story" },
  { href: "/contact", label: "Contact & showroom" },
];

export default async function Footer() {
  "use cache";
  cacheLife("days");
  const [{ brand, contact, social }, categories] = await Promise.all([getSettings(), getCategories()]);
  const year = new Date().getFullYear();

  return (
    <footer className="mt-24 px-3 pb-3 md:mt-32 md:px-5 md:pb-5">
      <div className="card relative overflow-hidden rounded-[calc(var(--radius)*1.5)]!">
        <div className="blob -right-24 -top-24 h-80 w-80 bg-primary/15" />
        <div className="blob -bottom-32 left-1/3 h-80 w-80 bg-accent/15" style={{ animationDelay: "-6s" }} />

        {/* Call to action row */}
        <div className="container-x relative flex flex-col gap-8 border-b border-line py-14 md:flex-row md:items-end md:justify-between md:py-20">
          <p className="font-display max-w-2xl text-[clamp(2rem,4.5vw,3.75rem)] leading-[1.02]">
            Let&apos;s design your <span className="em">washroom</span> together.
          </p>
          <Link href="/contact" className="btn-primary self-start md:self-auto">
            Book a showroom visit
            <span className="btn-icon">
              <ArrowUpRight size={16} />
            </span>
          </Link>
        </div>

        <div className="container-x relative grid gap-12 py-14 sm:grid-cols-2 lg:grid-cols-12">
          <div className="sm:col-span-2 lg:col-span-4">
            <div className="flex items-center gap-2.5">
              <BrandMark className="h-8 w-8" />
              <p className="font-display text-xl font-semibold tracking-[0.08em]">{brand.siteName}</p>
            </div>
            <p className="mt-5 max-w-sm text-sm leading-relaxed text-muted">{brand.footerText}</p>
            <div className="mt-6">
              <SocialIcons social={social} />
            </div>
          </div>
          <div className="lg:col-span-2">
            <p className="text-eyebrow text-muted">Collections</p>
            <ul className="mt-5 space-y-3 text-sm">
              {categories.map((c) => (
                <li key={c.id}>
                  <Link href={`/collections/${c.slug}`} className="text-fg/80 transition hover:text-primary">
                    {c.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
          <div className="lg:col-span-2">
            <p className="text-eyebrow text-muted">Explore</p>
            <ul className="mt-5 space-y-3 text-sm">
              {EXPLORE.map((l) => (
                <li key={l.href}>
                  <Link href={l.href} className="text-fg/80 transition hover:text-primary">
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
          <div className="sm:col-span-2 lg:col-span-4">
            <p className="text-eyebrow text-muted">Showroom</p>
            <address className="mt-5 space-y-3.5 text-sm not-italic text-fg/80">
              <p className="flex gap-3">
                <MapPin size={16} className="mt-0.5 shrink-0 text-primary" />
                <span className="whitespace-pre-line">{contact.address}</span>
              </p>
              {contact.hours && (
                <p className="flex gap-3">
                  <Clock size={16} className="mt-0.5 shrink-0 text-primary" />
                  {contact.hours}
                </p>
              )}
              {contact.phone && (
                <p className="flex gap-3">
                  <Phone size={16} className="mt-0.5 shrink-0 text-primary" />
                  <a href={`tel:${contact.phone.replace(/\s+/g, "")}`} className="hover:text-primary">
                    {contact.phone}
                  </a>
                </p>
              )}
              {contact.email && (
                <p className="flex gap-3">
                  <Mail size={16} className="mt-0.5 shrink-0 text-primary" />
                  <a href={`mailto:${contact.email}`} className="break-all hover:text-primary">
                    {contact.email}
                  </a>
                </p>
              )}
            </address>
          </div>
        </div>

        {/* Oversized wordmark */}
        <p
          aria-hidden
          className="text-gradient pointer-events-none relative select-none overflow-hidden whitespace-nowrap px-4 text-center font-display font-semibold leading-[0.85] opacity-[0.12]"
          style={{ fontSize: "clamp(3.5rem, 17vw, 16rem)" }}
        >
          {brand.siteName}
        </p>

        <div className="container-x relative flex flex-col gap-2 border-t border-line py-6 text-xs text-muted sm:flex-row sm:items-center sm:justify-between">
          <p>
            © {year} {brand.siteName}. All rights reserved.
          </p>
          <p>{brand.tagline}</p>
        </div>
      </div>
    </footer>
  );
}
