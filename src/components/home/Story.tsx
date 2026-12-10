import Image from "next/image";
import Link from "next/link";
import Parallax from "@/components/site/Parallax";
import ScrollText from "@/components/site/ScrollText";
import SplitHeading from "@/components/site/SplitHeading";

// Brand story: arched image with parallax, a slowly turning seal, and body copy that lights up word by word.
export default function Story({ eyebrow, title, body, image, seal }: { eyebrow: string; title: string; body: string; image: string; seal: string }) {
  return (
    <section className="container-x grid items-center gap-14 py-28 md:grid-cols-12 md:py-40">
      <div className="relative md:col-span-6" data-reveal="clip">
        <Parallax className="arch relative aspect-[4/5] max-h-[82svh] w-full">
          {image && <Image src={image} alt={title} fill sizes="(min-width: 768px) 50vw, 100vw" className="object-cover" />}
        </Parallax>
        <Seal text={seal} />
      </div>
      <div className="md:col-span-6 md:pl-8">
        <p className="chip" data-reveal>
          {eyebrow}
        </p>
        <SplitHeading text={title} className="font-display text-h1 mt-6" />
        <ScrollText text={body} className="mt-8 font-display text-2xl leading-snug md:text-[2rem]" />
        <Link href="/about" className="btn-ghost mt-10" data-reveal>
          Our story <span aria-hidden>→</span>
        </Link>
      </div>
    </section>
  );
}

// Circular text badge, slowly rotating.
function Seal({ text }: { text: string }) {
  const label = `${text} • `.repeat(2);
  return (
    <div className="absolute -bottom-8 -right-4 h-36 w-36 rounded-full border border-line bg-bg/80 backdrop-blur-md md:-right-10 md:h-44 md:w-44" aria-hidden>
      <svg viewBox="0 0 200 200" className="h-full w-full animate-[spin-slow_22s_linear_infinite] p-2">
        <defs>
          <path id="seal-path" d="M100,100 m-78,0 a78,78 0 1,1 156,0 a78,78 0 1,1 -156,0" />
        </defs>
        <text className="fill-fg text-[12px] uppercase tracking-[0.2em]">
          {/* Stretch or squeeze to exactly one lap of the circle (2π × 78). */}
          <textPath href="#seal-path" textLength={488} lengthAdjust="spacingAndGlyphs">
            {label}
          </textPath>
        </text>
      </svg>
      <svg viewBox="0 0 40 40" className="absolute left-1/2 top-1/2 h-10 w-10 -translate-x-1/2 -translate-y-1/2" fill="none">
        <path d="M20 4c3.2 4.4 5.5 7.4 5.5 10.2a5.5 5.5 0 1 1-11 0C14.5 11.4 16.8 8.4 20 4Z" fill="var(--primary)" />
        <path d="M6 22h28c0 7.5-5.8 13-14 13S6 29.5 6 22Z" stroke="currentColor" strokeWidth="1.8" />
      </svg>
    </div>
  );
}
