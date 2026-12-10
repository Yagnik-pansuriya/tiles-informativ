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
          <ul className="grid gap-3 md:grid-cols-3 md:gap-4">
            {about.values.map((v, i) => (
              <li
                key={v.title}
                className="spotlight group relative overflow-hidden rounded-[var(--radius)] border border-line bg-surface/50 p-8 md:p-10"
                data-reveal="tile"
                style={{ "--d": `${i * 120}ms` } as React.CSSProperties}
              >
                <span className="font-display text-7xl leading-none text-outline">{String(i + 1).padStart(2, "0")}</span>
                <h2 className="mt-10 font-display text-4xl transition-colors group-hover:text-primary">{v.title}</h2>
                <p className="mt-3 text-muted">{v.description}</p>
              </li>
            ))}
          </ul>
        </section>
      )}
      <Stats stats={home.stats} />
    </PageTransition>
  );
}
