import type { Metadata } from "next";
import Image from "next/image";
import Stats from "@/components/home/Stats";
import PageHeader from "@/components/site/PageHeader";
import PageTransition from "@/components/site/PageTransition";
import Parallax from "@/components/site/Parallax";
import ScrollText from "@/components/site/ScrollText";
import { getPageSeo, getSettings } from "@/lib/data";
import { buildMetadata } from "@/lib/seo";

export async function generateMetadata(): Promise<Metadata> {
  const [settings, seo] = await Promise.all([getSettings(), getPageSeo("/about")]);
  return buildMetadata(settings, {
    title: seo?.title || "About Us",
    description: seo?.description || settings.about.intro,
    keywords: seo?.keywords,
    image: seo?.ogImage || settings.about.image,
    noIndex: seo?.noIndex,
    path: "/about",
  });
}

export default async function AboutPage() {
  const { about, home } = await getSettings();
  const [lead, ...rest] = about.body.split(/\n{2,}/);
  return (
    <PageTransition>
      <PageHeader eyebrow="About" title={about.title} intro={about.intro} />
      {about.image && (
        <div className="container-x" data-reveal="clip">
          <Parallax className="relative aspect-[4/5] rounded-[calc(var(--radius)*1.5)] sm:aspect-[21/9]">
            <Image src={about.image} alt={about.title} fill priority sizes="100vw" className="object-cover" />
          </Parallax>
        </div>
      )}
      <section className="container-x grid gap-12 py-28 md:py-40 lg:grid-cols-12">
        <p className="chip h-fit w-fit lg:col-span-3" data-reveal>
          Our philosophy
        </p>
        <div className="lg:col-span-9">
          {lead && <ScrollText text={lead} className="font-display text-3xl leading-snug md:text-5xl" />}
          {rest.length > 0 && (
            <div className="mt-12 grid gap-6 text-lg leading-relaxed text-fg/70 md:grid-cols-2" data-reveal="blur">
              {rest.map((p, i) => (
                <p key={i}>{p}</p>
              ))}
            </div>
          )}
        </div>
      </section>
      {about.values.length > 0 && (
        <section className="container-x">
          <ul className="grid gap-3 md:grid-cols-3 md:gap-4 xl:grid-cols-5">
            {about.values.map((v, i) => (
              <li
                key={v.title}
                className="spotlight group relative overflow-hidden rounded-[var(--radius)] border border-line bg-surface/50 p-8 md:p-10 xl:p-8"
                data-reveal="tile"
                style={{ "--d": `${i * 120}ms` } as React.CSSProperties}
              >
                <span className="font-display text-7xl leading-none text-outline">{String(i + 1).padStart(2, "0")}</span>
                <h2 className="mt-10 font-display text-3xl transition-colors group-hover:text-primary xl:text-2xl">{v.title}</h2>
                <p className="mt-3 text-muted">{v.description}</p>
              </li>
            ))}
          </ul>
        </section>
      )}
      {about.gallery.length > 0 && (
        <section className="container-x pt-28 md:pt-40">
          <p className="chip mb-8 w-fit" data-reveal>
            Inside the factory
          </p>
          <ul className="grid grid-cols-2 gap-3 md:grid-cols-4 md:gap-4">
            {about.gallery.map((src, i) => (
              <li
                key={src + i}
                className="relative aspect-[4/5] overflow-hidden rounded-[var(--radius)] bg-surface"
                data-reveal="scale"
                style={{ "--d": `${(i % 4) * 90}ms` } as React.CSSProperties}
              >
                <Image src={src} alt="" fill sizes="(min-width: 768px) 25vw, 50vw" className="object-cover" />
              </li>
            ))}
          </ul>
        </section>
      )}
      {about.countries.length > 0 && (
        <section className="container-x grid gap-12 pt-28 md:pt-40 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <p className="chip w-fit" data-reveal>
              Global presence
            </p>
            <h2 className="mt-6 font-display text-4xl leading-tight md:text-5xl" data-reveal>
              Recognized in {about.countries.length} countries
            </h2>
            <ul className="mt-8 flex flex-wrap gap-2" data-reveal="blur">
              {about.countries.map((c) => (
                <li key={c} className="rounded-full border border-line px-3 py-1 text-sm text-muted">
                  {c}
                </li>
              ))}
            </ul>
          </div>
          {about.mapImage && (
            <div className="relative aspect-[3/2] overflow-hidden rounded-[var(--radius)] bg-white lg:col-span-8" data-reveal="clip">
              <Image src={about.mapImage} alt={`Countries served by ${about.title}`} fill sizes="(min-width: 1024px) 66vw, 100vw" className="object-contain" />
            </div>
          )}
        </section>
      )}
      {about.certifications.length > 0 && (
        <section className="container-x grid gap-12 pt-28 md:pt-40 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <p className="chip w-fit" data-reveal>
              Certifications
            </p>
            <ul className="mt-8 space-y-6">
              {about.certifications.map((c, i) => (
                <li key={c.title} className="border-t border-line pt-6" data-reveal style={{ "--d": `${i * 120}ms` } as React.CSSProperties}>
                  <h2 className="font-display text-3xl">{c.title}</h2>
                  <p className="mt-2 text-muted">{c.description}</p>
                </li>
              ))}
            </ul>
          </div>
          {about.certificatesImage && (
            <div className="relative aspect-[16/10] overflow-hidden rounded-[var(--radius)] bg-white lg:col-span-7" data-reveal="clip">
              <Image src={about.certificatesImage} alt="Certificates" fill sizes="(min-width: 1024px) 58vw, 100vw" className="object-contain" />
            </div>
          )}
        </section>
      )}
      <Stats stats={home.stats} />
    </PageTransition>
  );
}
