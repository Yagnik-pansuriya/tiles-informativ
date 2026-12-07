import type { Metadata } from "next";
import Image from "next/image";
import Stats from "@/components/home/Stats";
import PageHeader from "@/components/site/PageHeader";
import Parallax from "@/components/site/Parallax";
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
  return (
    <>
      <PageHeader eyebrow="About" title={about.title} intro={about.intro} />
      {about.image && (
        <div className="container-x" data-reveal="clip">
          <Parallax className="relative aspect-[21/9] rounded-[calc(var(--radius)*1.5)]">
            <Image src={about.image} alt={about.title} fill priority sizes="100vw" className="object-cover" />
          </Parallax>
        </div>
      )}
      <section className="container-x grid gap-12 py-28 lg:grid-cols-12">
        <div className="space-y-6 text-lg leading-relaxed text-fg/75 lg:col-span-7" data-reveal>
          {about.body.split(/\n{2,}/).map((p, i) => (
            <p key={i}>{p}</p>
          ))}
        </div>
        <ul className="space-y-8 lg:col-span-4 lg:col-start-9">
          {about.values.map((v, i) => (
            <li key={v.title} className="border-t border-line pt-6" data-reveal style={{ "--d": `${i * 90}ms` } as React.CSSProperties}>
              <h2 className="font-display text-3xl">{v.title}</h2>
              <p className="mt-2 text-muted">{v.description}</p>
            </li>
          ))}
        </ul>
      </section>
      <Stats stats={home.stats} />
    </>
  );
}
