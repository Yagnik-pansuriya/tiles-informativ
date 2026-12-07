import Image from "next/image";
import Link from "next/link";
import SplitHeading from "@/components/site/SplitHeading";

export default function Cta({ title, body, label, href, image }: { title: string; body: string; label: string; href: string; image?: string }) {
  return (
    <section className="container-x py-20">
      <div className="relative overflow-hidden rounded-[calc(var(--radius)*1.5)] border border-line px-6 py-24 text-center md:px-16 md:py-36" data-reveal="scale">
        {image && <Image src={image} alt="" fill sizes="100vw" className="object-cover opacity-30" />}
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,color-mix(in_oklab,var(--primary)_22%,transparent),transparent_65%)]" />
        <div className="relative mx-auto max-w-3xl">
          <SplitHeading text={title} className="font-display text-h1" />
          <p className="mx-auto mt-6 max-w-xl text-fg/75" data-reveal style={{ "--d": "200ms" } as React.CSSProperties}>
            {body}
          </p>
          {label && href && (
            <Link href={href} className="btn-primary mt-10" data-reveal style={{ "--d": "300ms" } as React.CSSProperties}>
              {label} <span aria-hidden>→</span>
            </Link>
          )}
        </div>
      </div>
    </section>
  );
}
