import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ViewTransition } from "react";
import Gallery from "@/components/product/Gallery";
import ProductStory from "@/components/product/ProductStory";
import Viewer3DButton from "@/components/product/Viewer3DButton";
import Breadcrumbs from "@/components/site/Breadcrumbs";
import JsonLd from "@/components/site/JsonLd";
import PageTransition from "@/components/site/PageTransition";
import FitImage from "@/components/site/FitImage";
import ProductCard from "@/components/site/ProductCard";
import SplitHeading from "@/components/site/SplitHeading";
import { getProductBySlug, getProducts, getRelatedProducts, getSettings } from "@/lib/data";
import { buildMetadata } from "@/lib/seo";
import { absoluteUrl } from "@/lib/site-url";

export async function generateStaticParams() {
  const products = await getProducts();
  // Cache Components needs at least one param at build time; unknown slugs 404.
  return products.length ? products.map((p) => ({ slug: p.slug })) : [{ slug: "__none__" }];
}

export async function generateMetadata({ params }: PageProps<"/products/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const [settings, product] = await Promise.all([getSettings(), getProductBySlug(slug)]);
  if (!product) return { title: "Product not found" };
  return buildMetadata(settings, {
    title: product.seoTitle || product.name,
    description: product.seoDescription || product.shortDescription,
    keywords: product.seoKeywords,
    image: product.ogImage || product.coverImage,
    canonical: product.canonicalUrl,
    noIndex: product.noIndex,
    path: `/products/${product.slug}`,
  });
}

export default async function ProductPage({ params }: PageProps<"/products/[slug]">) {
  const { slug } = await params;
  const product = await getProductBySlug(slug);
  if (!product) notFound();
  const [settings, related] = await Promise.all([getSettings(), getRelatedProducts(product)]);
  const { theme, brand } = settings;
  const images = product.gallery.length ? product.gallery : product.coverImage ? [product.coverImage] : [];

  const crumbs = [
    { label: "Home", href: "/" },
    { label: "Products", href: "/products" },
    ...(product.category ? [{ label: product.category.name, href: `/collections/${product.category.slug}` }] : []),
    { label: product.name, href: `/products/${product.slug}` },
  ];

  return (
    <PageTransition>
    <article className="overflow-x-clip">
      {/* Intro */}
      <section className="container-x grid min-h-[100svh] items-center gap-10 pb-16 pt-[calc(var(--header-h)+2.5rem)] lg:grid-cols-12">
        <div className="lg:col-span-5">
          <Breadcrumbs items={crumbs} />
          <p className="chip mt-10" data-reveal>
            {product.category?.name}
            {product.code ? ` · ${product.code}` : ""}
          </p>
          <SplitHeading as="h1" text={product.name} className="font-display text-hero mt-6" />
          {product.tagline && (
            <p className="mt-5 font-display text-2xl italic text-primary md:text-3xl" data-reveal style={{ "--d": "150ms" } as React.CSSProperties}>
              {product.tagline}
            </p>
          )}
          <p className="mt-6 max-w-lg leading-relaxed text-fg/75" data-reveal style={{ "--d": "220ms" } as React.CSSProperties}>
            {product.shortDescription}
          </p>
          <div className="mt-9 flex flex-wrap gap-3" data-reveal style={{ "--d": "300ms" } as React.CSSProperties}>
            {product.modelUrl && theme.enable3d && (
              <Viewer3DButton url={product.modelUrl} scale={product.modelScale} name={product.name} accent={theme.primary} />
            )}
            <Link href="/contact" className="btn-primary">
              Enquire at showroom <span aria-hidden>→</span>
            </Link>
          </div>
          {product.finishes.length > 0 && (
            <div className="mt-10" data-reveal style={{ "--d": "360ms" } as React.CSSProperties}>
              <p className="text-xs uppercase tracking-widest text-muted">Available finishes</p>
              <ul className="mt-3 flex flex-wrap gap-4">
                {product.finishes.map((f) => (
                  <li key={f.name} className="flex items-center gap-2 text-sm">
                    <span className="h-6 w-6 rounded-full border border-line shadow-inner" style={{ background: f.hex }} />
                    {f.name}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
        <div className="relative lg:col-span-7">
          <div aria-hidden className="aura -right-10 top-10 h-80 w-80" style={{ background: "color-mix(in oklab, var(--primary) 30%, transparent)" }} />
          <ViewTransition name={`product-${product.slug}`} share="morph">
            <div>
              {/* Whole image, never cropped: contained over a blurred copy of itself */}
              <div className="relative aspect-square overflow-hidden rounded-[calc(var(--radius)*1.5)] bg-surface ring-1 ring-line">
                {product.coverImage && (
                  <FitImage src={product.coverImage} alt={product.name} priority sizes="(min-width: 1024px) 58vw, 100vw" imgClassName="p-4 md:p-8" />
                )}
              </div>
            </div>
          </ViewTransition>
        </div>
      </section>

      {/* Scroll story */}
      <ProductStory
        name={product.name}
        highlights={product.highlights}
        modelUrl={product.modelUrl}
        modelScale={product.modelScale}
        fallbackImage={product.coverImage}
        accent={theme.primary}
        enable3d={theme.enable3d}
      />

      {/* Description + features */}
      <section className="container-x grid gap-14 py-28 lg:grid-cols-12">
        <div className="lg:col-span-5">
          <p className="chip" data-reveal>
            Overview
          </p>
          <SplitHeading text={`About ${product.name}`} className="font-display text-h2 mt-4" />
          <div className="mt-6 space-y-4 leading-relaxed text-fg/75" data-reveal>
            {product.description.split(/\n{2,}/).map((para, i) => (
              <p key={i}>{para}</p>
            ))}
          </div>
        </div>
        {product.features.length > 0 && (
          <ul className="grid gap-3 self-start sm:grid-cols-2 lg:col-span-7">
            {product.features.map((f, i) => (
              <li
                key={f.title}
                className="spotlight overflow-hidden rounded-[var(--radius)] border border-line bg-surface/50 p-8"
                data-reveal="tile"
                style={{ "--d": `${(i % 2) * 110}ms` } as React.CSSProperties}
              >
                <span className="font-display text-5xl leading-none text-outline">{String(i + 1).padStart(2, "0")}</span>
                <h3 className="mt-4 text-lg font-semibold">{f.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted">{f.description}</p>
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* Gallery */}
      {images.length > 1 && (
        <section className="container-x py-16">
          <h2 className="font-display text-h2 mb-10" data-reveal>
            Gallery
          </h2>
          <Gallery images={images} name={product.name} />
        </section>
      )}

      {/* Specifications */}
      {product.specs.length > 0 && (
        <section className="container-x grid gap-10 py-28 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <p className="chip" data-reveal>
              Technical
            </p>
            <h2 className="font-display text-h2 mt-4" data-reveal>
              Specifications
            </h2>
          </div>
          <dl className="lg:col-span-8">
            {product.specs.map((s, i) => (
              <div key={s.label} className="grid grid-cols-2 gap-6 border-b border-line py-5 transition-colors hover:bg-fg/[0.03]" data-reveal style={{ "--d": `${i * 50}ms` } as React.CSSProperties}>
                <dt className="text-muted">{s.label}</dt>
                <dd>{s.value}</dd>
              </div>
            ))}
            {product.code && (
              <div className="grid grid-cols-2 gap-6 border-b border-line py-5">
                <dt className="text-muted">Model code</dt>
                <dd>{product.code}</dd>
              </div>
            )}
          </dl>
        </section>
      )}

      {/* Related */}
      {related.length > 0 && (
        <section className="py-20">
          <div className="container-x mb-12 flex items-end justify-between">
            <h2 className="font-display text-h2" data-reveal>
              You may also like
            </h2>
            <Link href="/products" className="btn-ghost hidden md:inline-flex">
              All products →
            </Link>
          </div>
          <div className="container-x grid gap-x-6 gap-y-14 sm:grid-cols-2 lg:grid-cols-4">
            {related.map((p, i) => (
              <ProductCard key={p.id} product={p} index={i} />
            ))}
          </div>
        </section>
      )}

      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "Product",
          name: product.name,
          description: product.seoDescription || product.shortDescription,
          sku: product.code || undefined,
          mpn: product.code || undefined,
          image: images.map((i) => absoluteUrl(i)),
          brand: { "@type": "Brand", name: settings.seo.organizationName || brand.siteName },
          category: product.category?.name,
          url: absoluteUrl(`/products/${product.slug}`),
          additionalProperty: product.specs.map((s) => ({ "@type": "PropertyValue", name: s.label, value: s.value })),
        }}
      />
    </article>
    </PageTransition>
  );
}
