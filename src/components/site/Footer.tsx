import Link from "next/link";
import { cacheLife } from "next/cache";
import { getCategories, getSettings } from "@/lib/data";
import Logo from "./Logo";
import SocialIcons from "./SocialIcons";

export default async function Footer() {
  "use cache";
  cacheLife("days");
  const [{ brand, contact, social }, categories] = await Promise.all([getSettings(), getCategories()]);
  const year = new Date().getFullYear();

  return (
    <footer className="relative mt-32 border-t border-line">
      <div className="container-x grid gap-14 py-20 md:grid-cols-12">
        <div className="md:col-span-5">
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
        <div className="md:col-span-3">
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
        <div className="md:col-span-4">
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
      <div className="container-x flex flex-col gap-3 border-t border-line py-8 text-xs text-muted sm:flex-row sm:items-center sm:justify-between">
        <p>
          © {year} {brand.siteName}. All rights reserved.
        </p>
        <p>{brand.tagline}</p>
      </div>
      {/* Oversized wordmark */}
      <p
        aria-hidden
        className="pointer-events-none select-none overflow-hidden whitespace-nowrap text-center font-display leading-none text-fg/[0.04]"
        style={{ fontSize: "clamp(4rem, 19vw, 18rem)" }}
      >
        {brand.siteName}
      </p>
    </footer>
  );
}
