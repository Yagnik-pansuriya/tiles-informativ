import Image from "next/image";
import type { CSSProperties, ReactNode } from "react";
import type { ImageLayout } from "@/lib/settings-schema";

// CSS variables for an admin-set image layout; the .sized-* classes in globals.css switch them per screen size
// (mobile < 768px, tablet 768–1023px, laptop 1024px+). Height 0 means "automatic" (the image's own proportions).
export function layoutVars(l: ImageLayout): CSSProperties {
  const h = (n: number) => (n > 0 ? `${n}px` : "auto");
  return {
    "--h-m": h(l.mobile.height),
    "--h-t": h(l.tablet.height),
    "--h-d": h(l.desktop.height),
    "--w-m": `${l.mobile.width}%`,
    "--w-t": `${l.tablet.width}%`,
    "--w-d": `${l.desktop.width}%`,
    "--cols-m": l.mobile.cols,
    "--cols-t": l.tablet.cols,
    "--cols-d": l.desktop.cols,
    "--fit": l.fit,
    "--pos": l.position,
    "--ml": l.align === "left" ? "0" : "auto",
    "--mr": l.align === "right" ? "0" : "auto",
  } as CSSProperties;
}

// Image with width / height / fit set from the admin. `children` lets a wrapper (e.g. Parallax) sit around the image.
export default function SizedImage({
  src,
  alt,
  layout,
  sizes,
  priority,
  className = "",
  wrap,
}: {
  src: string;
  alt: string;
  layout: ImageLayout;
  sizes: string;
  priority?: boolean;
  className?: string;
  wrap?: (img: ReactNode) => ReactNode;
}) {
  const img = <Image src={src} alt={alt} width={0} height={0} sizes={sizes} priority={priority} className="sized-img" />;
  return (
    <div className={`sized-box ${className}`} style={layoutVars(layout)}>
      {wrap ? wrap(img) : img}
    </div>
  );
}
