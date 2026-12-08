import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowUpRight } from "lucide-react";
import Gallery from "@/components/product/Gallery";
import ProductMedia from "@/components/product/ProductMedia";
import ProductStory from "@/components/product/ProductStory";
import Viewer3DButton from "@/components/product/Viewer3DButton";
import Breadcrumbs from "@/components/site/Breadcrumbs";
import JsonLd from "@/components/site/JsonLd";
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
    <article>
      {/* Intro */}
      <section className="relative overflow-hidden">
        <div className="blob -right-32 top-20 h-[28rem] w-[28rem] bg-primary/15" />
        <div className="blob -left-24 bottom-0 h-72 w-72 bg-accent/20" style={{ animationDelay: "-6s" }} />
        <div className="container-x relative grid items-start gap-10 pb-16 pt-[calc(var(--header-h)+2.5rem)] lg:grid-cols-12 lg:gap-14 lg:pt-[calc(var(--header-h)+3.5rem)]">
          <div className="lg:sticky lg:top-[calc(var(--header-h)+2rem)] lg:order-2 lg:col-span-5">
            <Breadcrumbs items={crumbs} />
            <p className="tag mt-8" data-reveal>
              {product.category?.name ?? "Product"}
              {product.code ? ` · ${product.code}` : ""}
            </p>
            <SplitHeading as="h1" text={product.name} className="font-display text-h1 mt-5" />
            {product.tagline && (
              <p className="em mt-4 block text-3xl md:text-4xl" data-reveal style={{ "--d": "150ms" } as React.CSSProperties}>
                {product.tagline}
              </p>
            )}
            <p className="mt-6 max-w-lg leading-relaxed text-fg/70" data-reveal style={{ "--d": "220ms" } as React.CSSProperties}>
              {product.shortDescription}
            </p>
            <div className="mt-8 flex flex-wrap gap-3" data-reveal style={{ "--d": "300ms" } as React.CSSProperties}>
              <Link href="/contact" className="btn-primary">
                Enquire at showroom
                <span className="btn-icon">
                  <ArrowUpRight size={16} />
                </span>
              </Link>
              {product.modelUrl && theme.enable3d && (
                <Viewer3DButton url={product.modelUrl} scale={product.modelScale} name={product.name} accent={theme.primary} />
              )}
            </div>
            {product.finishes.length > 0 && (
              <div className="mt-9" data-reveal style={{ "--d": "360ms" } as React.CSSProperties}>
                <p className="text-eyebrow text-muted">Available finishes</p>
                <ul className="mt-3 flex flex-wrap gap-2">
                  {product.finishes.map((f) => (
                    <li key={f.name} className="flex items-center gap-2 rounded-full border border-line bg-surface py-1.5 pl-1.5 pr-3.5 text-sm">
                      <span className="h-6 w-6 rounded-full border border-line shadow-inner" style={{ background: f.hex }} />
                      {f.name}
                    </li>
                  ))}
                </ul>
              </div>
            )}
            {product.specs.length > 0 && (
              <dl className="mt-8 grid grid-cols-2 gap-2" data-reveal style={{ "--d": "420ms" } as React.CSSProperties}>
                {product.specs.slice(0, 4).map((s) => (
                  <div key={s.label} className="rounded-xl border border-line bg-surface px-3.5 py-2.5">
                    <dt className="text-[0.7rem] text-muted">{s.label}</dt>
                    <dd className="mt-0.5 text-sm font-medium">{s.value}</dd>
                  </div>
                ))}
              </dl>
            )}
          </div>
          <div className="lg:order-1 lg:col-span-7" data-reveal="scale">
            <ProductMedia images={images} name={product.name} has3d={!!product.modelUrl && theme.enable3d} />
          </div>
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
      <section className="container-x grid gap-12 py-24 lg:grid-cols-12 lg:gap-14">
        <div className="lg:col-span-5">
          <p className="tag" data-reveal>
            Overview
          </p>
          <SplitHeading text={`About *${product.name}*`} className="font-display text-h2 mt-5" />
          <div className="mt-6 space-y-4 leading-relaxed text-fg/70" data-reveal>
            {product.description.split(/\n{2,}/).map((para, i) => (
              <p key={i}>{para}</p>
            ))}
          </div>
        </div>
        {product.features.length > 0 && (
          <ul className="grid gap-4 self-start sm:grid-cols-2 lg:col-span-7">
            {product.features.map((f, i) => (
              <li key={f.title} className="card group p-7 transition-all duration-500 hover:-translate-y-1 hover:shadow-lift" data-reveal style={{ "--d": `${i * 80}ms` } as React.CSSProperties}>
                <span className="grid h-11 w-11 place-items-center rounded-xl bg-primary/10 font-display text-sm font-semibold text-primary transition-colors duration-500 group-hover:bg-primary group-hover:text-on-primary">
                  {String(i + 1).padStart(2, "0")}
                </span>
                <h3 className="mt-5 text-lg font-semibold">{f.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted">{f.description}</p>
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* Gallery */}
      {images.length > 1 && (
        <section className="container-x py-12">
          <div className="mb-10 flex items-end justify-between gap-4">
            <h2 className="font-display text-h2" data-reveal>
              Gallery
            </h2>
            <p className="text-sm text-muted" data-reveal>
              Tap an image to enlarge
            </p>
          </div>
          <Gallery images={images} name={product.name} />
        </section>
      )}

      {/* Specifications */}
      {product.specs.length > 0 && (
        <section className="container-x grid gap-10 py-24 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <p className="tag" data-reveal>
              Technical
            </p>
            <h2 className="font-display text-h2 mt-5" data-reveal>
              Specifications
            </h2>
            <p className="mt-4 max-w-xs text-sm text-muted" data-reveal>
              Need drawings or installation guides? Our showroom team will share them.
            </p>
          </div>
          <dl className="card overflow-hidden lg:col-span-8">
            {[...product.specs, ...(product.code ? [{ label: "Model code", value: product.code }] : [])].map((s, i) => (
              <div
                key={s.label}
                className="grid grid-cols-[minmax(0,2fr)_minmax(0,3fr)] gap-6 border-b border-line px-6 py-4 transition-colors last:border-b-0 even:bg-soft/60 hover:bg-primary/[0.04] md:px-8 md:py-5"
                data-reveal="fade"
                style={{ "--d": `${i * 40}ms` } as React.CSSProperties}
              >
                <dt className="text-sm text-muted">{s.label}</dt>
                <dd className="text-sm font-medium md:text-base">{s.value}</dd>
              </div>
            ))}
          </dl>
        </section>
      )}

      {/* Related */}
      {related.length > 0 && (
        <section className="py-16">
          <div className="container-x mb-10 flex items-end justify-between">
            <h2 className="font-display text-h2" data-reveal>
              You may also <span className="em">like</span>
            </h2>
            <Link href="/products" className="btn-ghost hidden md:inline-flex">
              All products
              <span className="btn-icon">
                <ArrowUpRight size={16} />
              </span>
            </Link>
          </div>
          <div className="container-x grid gap-4 sm:grid-cols-2 md:gap-6 lg:grid-cols-4">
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
  );
}
