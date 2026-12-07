import Image from "next/image";
import Link from "next/link";
import type { PublicProduct } from "@/lib/types";

export default function ProductCard({ product, index = 0, priority = false }: { product: PublicProduct; index?: number; priority?: boolean }) {
  const hoverImage = product.gallery.find((g) => g !== product.coverImage);
  return (
    <Link
      href={`/products/${product.slug}`}
      className="group block"
      data-reveal
      style={{ "--d": `${(index % 3) * 90}ms` } as React.CSSProperties}
    >
      <div className="relative aspect-[4/5] overflow-hidden rounded-[var(--radius)] bg-surface">
        {product.coverImage && (
          <Image
            src={product.coverImage}
            alt={product.name}
            fill
            priority={priority}
            sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
            className="object-cover transition-transform duration-[1.4s] ease-out-expo group-hover:scale-[1.06]"
          />
        )}
        {hoverImage && (
          <Image
            src={hoverImage}
            alt=""
            fill
            sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
            className="object-cover opacity-0 transition-opacity duration-700 group-hover:opacity-100"
          />
        )}
        <div className="absolute left-4 top-4 flex gap-2">
          {product.modelUrl && <span className="glass rounded-full px-3 py-1 text-[0.65rem] uppercase tracking-[0.2em]">3D</span>}
          {product.category && (
            <span className="glass rounded-full px-3 py-1 text-[0.65rem] uppercase tracking-[0.2em]">{product.category.name}</span>
          )}
        </div>
        <div className="absolute inset-x-4 bottom-4 flex translate-y-3 items-center justify-between opacity-0 transition-all duration-500 group-hover:translate-y-0 group-hover:opacity-100">
          <span className="glass rounded-full px-4 py-2 text-xs">View details</span>
          <span className="flex h-10 w-10 items-center justify-center rounded-full bg-primary text-bg">→</span>
        </div>
      </div>
      <div className="mt-5 flex items-start justify-between gap-4">
        <div>
          <h3 className="font-display text-2xl leading-tight">{product.name}</h3>
          <p className="mt-1 line-clamp-2 text-sm text-muted">{product.tagline || product.shortDescription}</p>
        </div>
        {product.code && <span className="shrink-0 pt-1 text-[0.7rem] tracking-widest text-muted">{product.code}</span>}
      </div>
    </Link>
  );
}
