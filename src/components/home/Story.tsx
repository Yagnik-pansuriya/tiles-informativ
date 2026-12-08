import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight, ShieldCheck } from "lucide-react";
import Parallax from "@/components/site/Parallax";
import SplitHeading from "@/components/site/SplitHeading";

function SpinBadge() {
  return (
    <div className="relative grid h-32 w-32 place-items-center rounded-full bg-primary text-on-primary shadow-lift md:h-40 md:w-40">
      <svg viewBox="0 0 100 100" className="animate-spin-slow absolute inset-0 h-full w-full" aria-hidden>
        <defs>
          <path id="badge-circle" d="M50,50 m-38,0 a38,38 0 1,1 76,0 a38,38 0 1,1 -76,0" />
        </defs>
        <text fontSize="8.6" fontWeight="600" letterSpacing="2.4" fill="currentColor">
          <textPath href="#badge-circle">CRAFTED IN CERAMIC • DESIGNED TO LAST •</textPath>
        </text>
      </svg>
      <svg viewBox="0 0 24 24" className="h-8 w-8 md:h-10 md:w-10" fill="currentColor" aria-hidden>
        <path d="M12 2.5c-4 5.1-6.2 8.8-6.2 11.8a6.2 6.2 0 0 0 12.4 0c0-3-2.2-6.7-6.2-11.8Z" />
      </svg>
    </div>
  );
}

export default function Story({ eyebrow, title, body, image }: { eyebrow: string; title: string; body: string; image: string }) {
  return (
    <section className="container-x grid items-center gap-14 py-24 md:py-36 lg:grid-cols-12 lg:gap-10">
      <div className="relative lg:col-span-7">
        <div data-reveal="clip">
          <Parallax className="relative aspect-[16/11] rounded-[calc(var(--radius)*1.3)]">
            {image && <Image src={image} alt={title.replace(/\*/g, "")} fill sizes="(min-width: 1024px) 58vw, 100vw" className="object-cover" />}
          </Parallax>
        </div>
        <div className="absolute -bottom-10 right-4 md:-right-8" data-reveal="scale" style={{ "--d": "300ms" } as React.CSSProperties}>
          <SpinBadge />
        </div>
        <div
          className="glass animate-float absolute left-4 top-4 hidden items-center gap-3 rounded-2xl p-3 pr-5 shadow-lift sm:flex md:left-6 md:top-6"
          data-reveal="left"
          style={{ "--d": "450ms" } as React.CSSProperties}
        >
          <span className="grid h-10 w-10 place-items-center rounded-xl bg-primary/10 text-primary">
            <ShieldCheck size={20} />
          </span>
          <span>
            <span className="block text-sm font-semibold">Anti-bacterial glaze</span>
            <span className="block text-xs text-muted">Easy-clean for decades</span>
          </span>
        </div>
      </div>
      <div className="lg:col-span-5 lg:pl-8">
        <p className="tag" data-reveal>
          {eyebrow}
        </p>
        <SplitHeading text={title} className="font-display text-h2 mt-5" />
        <p className="mt-6 whitespace-pre-line text-lg leading-relaxed text-fg/65" data-reveal style={{ "--d": "150ms" } as React.CSSProperties}>
          {body}
        </p>
        <Link href="/about" className="btn-ghost mt-8" data-reveal style={{ "--d": "250ms" } as React.CSSProperties}>
          Our story
          <span className="btn-icon">
            <ArrowUpRight size={16} />
          </span>
        </Link>
      </div>
    </section>
  );
}
