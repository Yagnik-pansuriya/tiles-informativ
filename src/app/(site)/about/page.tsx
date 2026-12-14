import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import Stats from "@/components/home/Stats";
import CertificateWall from "@/components/site/CertificateWall";
import DeveloperCredit from "@/components/site/DeveloperCredit";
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
      <PageHeader eyebrow="About" title={about.title} intro={about.intro}>
        {about.ctaLabel && about.ctaHref && (
          <div className="mt-10" data-reveal style={{ "--d": "300ms" } as React.CSSProperties}>
            <Link href={about.ctaHref} className="btn-primary">
              {about.ctaLabel}
            </Link>
          </div>
        )}
      </PageHeader>
      {about.image && (
        <div className="container-x" data-reveal="clip">
          <Parallax className="relative aspect-[4/5] rounded-[calc(var(--radius)*1.5)] sm:aspect-[21/9]">
            <Image src={about.image} alt={about.title} fill priority sizes="100vw" className="object-cover" />
          </Parallax>
        </div>
      )}
      <section className="container-x grid gap-12 py-28 md:py-40 lg:grid-cols-12">
        <div className="lg:col-span-3">
          <p className="chip h-fit w-fit" data-reveal>
            Our philosophy
          </p>
          {about.statement && (
            <p className="mt-8 text-sm font-semibold uppercase leading-relaxed tracking-[0.14em] text-primary" data-reveal style={{ "--d": "120ms" } as React.CSSProperties}>
              {about.statement}
            </p>
          )}
        </div>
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
      {about.pillars.length > 0 && (
        <section id="vision" className="container-x pb-28 md:pb-40">
          <ul className="grid gap-px overflow-hidden rounded-[calc(var(--radius)*1.5)] border border-line bg-line md:grid-cols-3">
            {about.pillars.map((p, i) => (
              <li key={p.title + i} className="flex flex-col bg-bg p-8 md:p-10" data-reveal style={{ "--d": `${i * 140}ms` } as React.CSSProperties}>
                <span className="text-xs font-medium uppercase tracking-[0.2em] text-muted">{String(i + 1).padStart(2, "0")}</span>
                <h2 className="mt-6 font-display text-4xl text-primary md:text-5xl">{p.title}</h2>
                {p.lead && <p className="mt-6 font-display text-2xl leading-snug">{p.lead}</p>}
                {p.body && <p className="mt-5 leading-relaxed text-fg/70">{p.body}</p>}
              </li>
            ))}
          </ul>
        </section>
      )}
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
      {about.journey.length > 0 && (
        <section className="container-x pt-28 md:pt-40">
          <div className="max-w-3xl">
            <p className="chip w-fit" data-reveal>
              Our journey
            </p>
            {about.journeyTitle && (
              <h2 className="mt-6 font-display text-4xl leading-tight md:text-6xl" data-reveal>
                {about.journeyTitle}
              </h2>
            )}
            {about.journeyIntro && (
              <p className="mt-6 text-lg leading-relaxed text-fg/70" data-reveal="blur">
                {about.journeyIntro}
              </p>
            )}
          </div>
          <ol className="relative mt-16 md:mt-24">
            <span aria-hidden className="absolute bottom-0 left-[1.1rem] top-0 w-px bg-gradient-to-b from-primary via-line to-transparent md:left-1/2" />
            {about.journey.map((m, i) => {
              const right = i % 2 === 1;
              return (
                <li key={m.year + m.title + i} className="relative grid pb-14 pl-14 last:pb-0 md:grid-cols-2 md:gap-24 md:pb-20 md:pl-0">
                  <span aria-hidden className="absolute left-[1.1rem] top-3 h-3 w-3 -translate-x-1/2 rounded-full bg-primary ring-8 ring-bg md:left-1/2" />
                  <div
                    className={right ? "md:col-start-2" : "md:text-right"}
                    data-reveal
                    style={{ "--d": "80ms" } as React.CSSProperties}
                  >
                    <p className="font-display text-5xl leading-none text-outline md:text-7xl">{m.year}</p>
                    <div className={`mt-5 flex items-start gap-5 ${right ? "" : "md:flex-row-reverse"}`}>
                      {m.image && (
                        <span className="relative h-16 w-16 shrink-0 overflow-hidden rounded-[var(--radius)] border border-line bg-surface p-2">
                          <span className="relative block h-full w-full">
                            <Image src={m.image} alt="" fill sizes="64px" className="object-contain" />
                          </span>
                        </span>
                      )}
                      <div>
                        <h3 className="font-display text-2xl md:text-3xl">{m.title}</h3>
                        {m.description && <p className="mt-2 leading-relaxed text-muted">{m.description}</p>}
                      </div>
                    </div>
                  </div>
                </li>
              );
            })}
          </ol>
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
      {about.certificateGallery.length > 0 && (
        <section className="container-x pt-28 md:pt-40">
          <h2 className="mb-10 font-display text-4xl leading-tight md:text-5xl" data-reveal>
            {about.certificatesTitle || "Certificates"}
          </h2>
          <CertificateWall images={about.certificateGallery} />
        </section>
      )}
      <Stats stats={home.stats} />
      <DeveloperCredit />
    </PageTransition>
  );
}
