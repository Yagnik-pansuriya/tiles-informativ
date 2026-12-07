import Image from "next/image";
import Link from "next/link";
import Parallax from "@/components/site/Parallax";
import SplitHeading from "@/components/site/SplitHeading";

export default function Story({ eyebrow, title, body, image }: { eyebrow: string; title: string; body: string; image: string }) {
  return (
    <section className="container-x grid items-center gap-12 py-28 md:grid-cols-12 md:py-40">
      <div className="md:col-span-7" data-reveal="clip">
        <Parallax className="relative aspect-[4/3] rounded-[var(--radius)]">
          {image && <Image src={image} alt={title} fill sizes="(min-width: 768px) 58vw, 100vw" className="object-cover" />}
        </Parallax>
      </div>
      <div className="md:col-span-5 md:pl-6">
        <p className="text-eyebrow text-primary" data-reveal>
          {eyebrow}
        </p>
        <SplitHeading text={title} className="font-display text-h2 mt-4" />
        <p className="mt-6 whitespace-pre-line leading-relaxed text-fg/70" data-reveal style={{ "--d": "150ms" } as React.CSSProperties}>
          {body}
        </p>
        <Link href="/about" className="btn-ghost mt-8" data-reveal style={{ "--d": "250ms" } as React.CSSProperties}>
          Our story <span aria-hidden>→</span>
        </Link>
      </div>
    </section>
  );
}
