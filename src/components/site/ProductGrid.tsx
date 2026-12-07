import JsonLd from "./JsonLd";
import ProductCard from "./ProductCard";
import type { PublicProduct } from "@/lib/types";
import { absoluteUrl } from "@/lib/site-url";

export default function ProductGrid({ products, listName }: { products: PublicProduct[]; listName: string }) {
  if (!products.length) {
    return <p className="container-x py-20 text-center text-muted">No products here yet — check back soon.</p>;
  }
  return (
    <>
      <div className="container-x grid gap-x-6 gap-y-14 sm:grid-cols-2 lg:grid-cols-3">
        {products.map((p, i) => (
          <ProductCard key={p.id} product={p} index={i} priority={i < 3} />
        ))}
      </div>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "ItemList",
          name: listName,
          itemListElement: products.map((p, i) => ({ "@type": "ListItem", position: i + 1, url: absoluteUrl(`/products/${p.slug}`), name: p.name })),
        }}
      />
    </>
  );
}
