import Image from "next/image";
import clsx from "clsx";

// Shows the whole image (no cropping) over a blurred, zoomed copy of itself, so
// any aspect ratio fills its frame without letterbox bars. Parent must be `relative`.
export default function FitImage({
  src,
  alt,
  sizes,
  priority,
  className,
  imgClassName,
}: {
  src: string;
  alt: string;
  sizes: string;
  priority?: boolean;
  className?: string;
  imgClassName?: string;
}) {
  return (
    <div className={clsx("absolute inset-0 overflow-hidden", className)}>
      <Image src={src} alt="" aria-hidden fill sizes="64px" className="scale-125 object-cover opacity-80 blur-2xl" />
      <Image src={src} alt={alt} fill priority={priority} sizes={sizes} className={clsx("object-contain", imgClassName)} />
    </div>
  );
}
