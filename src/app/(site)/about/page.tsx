import type { Metadata } from "next";
import Image from "next/image";
import { Droplets, ShieldCheck, Sparkles } from "lucide-react";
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
  const icons = [Sparkles, ShieldCheck, Droplets];
  return (
    <>
      <PageHeader eyebrow="About" title={about.title} intro={about.intro} />
      {about.image && (
        <div className="container-x" data-reveal="clip">
          <Parallax className="relative aspect-[4/3] rounded-[calc(var(--radius)*1.5)] md:aspect-[21/9]">
            <Image src={about.image} alt={about.title.replace(/\*/g, "")} fill priority sizes="100vw" className="object-cover" />
          </Parallax>
        </div>
      )}
      <section className="container-x grid gap-12 py-24 lg:grid-cols-12">
        <div className="lg:col-span-6">
          <p className="tag" data-reveal>
            Our story
          </p>
          <div className="mt-6 space-y-6 text-lg leading-relaxed text-fg/70" data-reveal>
            {about.body.split(/\n{2,}/).map((p, i) => (
              <p key={i}>{p}</p>
            ))}
          </div>
        </div>
        <ul className="grid gap-4 lg:col-span-5 lg:col-start-8">
          {about.values.map((v, i) => {
            const Icon = icons[i % icons.length];
            return (
              <li
                key={v.title}
                className="card group flex gap-5 p-6 transition-all duration-500 hover:-translate-y-1 hover:shadow-lift"
                data-reveal="right"
                style={{ "--d": `${i * 100}ms` } as React.CSSProperties}
              >
                <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-primary/10 text-primary transition-colors duration-500 group-hover:bg-primary group-hover:text-on-primary">
                  <Icon size={22} />
                </span>
                <div>
                  <h2 className="font-display text-2xl">{v.title}</h2>
                  <p className="mt-1.5 text-muted">{v.description}</p>
                </div>
              </li>
            );
          })}
        </ul>
      </section>
      <Stats stats={home.stats} />
    </>
  );
}
