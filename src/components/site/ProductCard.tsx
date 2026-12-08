import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight, Box } from "lucide-react";
import type { PublicProduct } from "@/lib/types";

// Square, contained image so the whole product is always visible (never cropped).
export default function ProductCard({ product, index = 0, priority = false }: { product: PublicProduct; index?: number; priority?: boolean }) {
  return (
    <Link
      href={`/products/${product.slug}`}
      className="group block h-full"
      data-reveal
      style={{ "--d": `${(index % 3) * 90}ms` } as React.CSSProperties}
    >
      <article className="card flex h-full flex-col p-2 transition-all duration-700 ease-out-expo group-hover:-translate-y-1.5 group-hover:shadow-lift">
        <div className="studio relative aspect-square overflow-hidden rounded-[calc(var(--radius)-6px)]">
          {product.coverImage && (
            <Image
              src={product.coverImage}
              alt={product.name}
              fill
              priority={priority}
              sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
              className="object-contain transition-transform duration-[1.4s] ease-out-expo group-hover:scale-[1.04]"
            />
          )}
          <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
            {product.category && (
              <span className="glass rounded-full px-3 py-1 text-[0.65rem] font-semibold uppercase tracking-[0.14em] text-fg/80">{product.category.name}</span>
            )}
            {product.modelUrl && (
              <span className="glass flex items-center gap-1 rounded-full px-2.5 py-1 text-[0.65rem] font-semibold uppercase tracking-[0.14em] text-primary">
                <Box size={12} /> 3D
              </span>
            )}
          </div>
          <span className="absolute bottom-3 right-3 grid h-11 w-11 translate-y-3 place-items-center rounded-full bg-primary text-on-primary opacity-0 shadow-lg transition-all duration-500 ease-out-expo group-hover:translate-y-0 group-hover:opacity-100">
            <ArrowUpRight size={18} />
          </span>
        </div>
        <div className="flex flex-1 flex-col px-3 pb-3 pt-4">
          <div className="flex items-start justify-between gap-3">
            <h3 className="font-display text-xl leading-tight">{product.name}</h3>
            {product.code && <span className="mt-0.5 shrink-0 rounded-full bg-soft px-2.5 py-1 text-[0.65rem] font-semibold tracking-wider text-muted">{product.code}</span>}
          </div>
          <p className="mt-1.5 line-clamp-2 text-sm leading-relaxed text-muted">{product.tagline || product.shortDescription}</p>
          {product.finishes.length > 0 && (
            <div className="mt-auto flex items-center gap-1.5 pt-4">
              {product.finishes.slice(0, 5).map((f) => (
                <span key={f.name} title={f.name} className="h-4 w-4 rounded-full border border-line shadow-inner" style={{ background: f.hex }} />
              ))}
              {product.finishes.length > 5 && <span className="text-xs text-muted">+{product.finishes.length - 5}</span>}
            </div>
          )}
        </div>
      </article>
    </Link>
  );
}
