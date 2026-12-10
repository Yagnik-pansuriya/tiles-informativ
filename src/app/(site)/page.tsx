import type { Metadata } from "next";
import CategoriesGrid from "@/components/home/CategoriesGrid";
import Cta from "@/components/home/Cta";
import Hero from "@/components/home/Hero";
import HorizontalGallery from "@/components/home/HorizontalGallery";
import Marquee from "@/components/home/Marquee";
import Showcase from "@/components/home/Showcase";
import Stats from "@/components/home/Stats";
import Story from "@/components/home/Story";
import JsonLd from "@/components/site/JsonLd";
import PageTransition from "@/components/site/PageTransition";
import { getCategories, getFeaturedProducts, getHeroSlides, getPageSeo, getProducts, getSettings } from "@/lib/data";
import { buildMetadata } from "@/lib/seo";
import type { HomeSectionId } from "@/lib/settings-schema";
import { absoluteUrl, SITE_URL } from "@/lib/site-url";

export async function generateMetadata(): Promise<Metadata> {
  const [settings, seo] = await Promise.all([getSettings(), getPageSeo("/")]);
  return buildMetadata(settings, {
    title: seo?.title || null,
    description: seo?.description,
    keywords: seo?.keywords,
    image: seo?.ogImage,
    noIndex: seo?.noIndex,
    path: "/",
  });
}

export default async function HomePage() {
  const [settings, slides, featured, categories, products] = await Promise.all([
    getSettings(),
    getHeroSlides(),
    getFeaturedProducts(),
    getCategories(),
    getProducts(),
  ]);
  const { home, theme, brand, seo, contact, social } = settings;

  const sections: Record<HomeSectionId, React.ReactNode> = {
    marquee: <Marquee items={home.marqueeItems} />,
    showcase: (
      <Showcase
        eyebrow={home.showcaseEyebrow}
        title={home.showcaseTitle}
        accent={theme.primary}
        enable3d={theme.enable3d}
        items={featured.map((p) => ({
          slug: p.slug,
          name: p.name,
          code: p.code,
          tagline: p.tagline,
          shortDescription: p.shortDescription,
          category: p.category?.name ?? null,
          modelUrl: p.modelUrl,
          modelScale: p.modelScale,
          coverImage: p.coverImage,
          specs: p.specs,
        }))}
      />
    ),
    categories: <CategoriesGrid categories={categories} title={home.categoriesTitle} subtitle={home.categoriesSubtitle} />,
    story: <Story eyebrow={home.storyEyebrow} title={home.storyTitle} body={home.storyBody} image={home.storyImage} seal={`${brand.siteName} • ${home.storyEyebrow}`} />,
    gallery: (
      <HorizontalGallery
        title={home.galleryTitle}
        items={products.slice(0, 10).map((p) => ({
          slug: p.slug,
          name: p.name,
          tagline: p.tagline,
          coverImage: p.coverImage,
          category: p.category?.name ?? null,
        }))}
      />
    ),
    stats: <Stats stats={home.stats} />,
    cta: <Cta title={home.ctaTitle} body={home.ctaBody} label={home.ctaLabel} href={home.ctaHref} />,
  };

  const sameAs = Object.values(social).filter(Boolean);

  return (
    <PageTransition>
      <Hero slides={slides} primary={theme.primary} accent={theme.accent} enable3d={theme.enable3d} />
      {home.sections.filter((s) => s.enabled).map((s) => (
        <div key={s.id}>{sections[s.id]}</div>
      ))}
      <JsonLd
        data={[
          {
            "@context": "https://schema.org",
            "@type": "Organization",
            name: seo.organizationName || brand.siteName,
            url: SITE_URL,
            logo: absoluteUrl(brand.logoUrl || undefined),
            email: contact.email || undefined,
            telephone: contact.phone || undefined,
            address: contact.address || undefined,
            sameAs: sameAs.length ? sameAs : undefined,
          },
          { "@context": "https://schema.org", "@type": "WebSite", name: brand.siteName, url: SITE_URL },
        ]}
      />
    </PageTransition>
  );
}
