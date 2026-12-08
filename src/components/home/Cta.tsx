import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import SplitHeading from "@/components/site/SplitHeading";

export default function Cta({ title, body, label, href, image }: { title: string; body: string; label: string; href: string; image?: string }) {
  return (
    <section className="container-x py-16 md:py-20">
      <div
        className="relative overflow-hidden rounded-[calc(var(--radius)*1.6)] bg-primary px-6 py-20 text-center text-on-primary shadow-lift md:px-16 md:py-32"
        data-reveal="scale"
      >
        {image && <Image src={image} alt="" fill sizes="100vw" className="object-cover opacity-20 mix-blend-luminosity" />}
        <div className="blob -left-20 -top-20 h-96 w-96 bg-accent/50" />
        <div className="blob -bottom-24 right-0 h-96 w-96 bg-white/25" style={{ animationDelay: "-8s" }} />
        {/* Ripples */}
        <div aria-hidden className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2">
          {[0, 1, 2].map((i) => (
            <span
              key={i}
              className="absolute left-1/2 top-1/2 h-[34rem] w-[34rem] -translate-x-1/2 -translate-y-1/2 rounded-full border border-current opacity-0"
              style={{ animation: `ripple 7.5s ease-out ${i * 2.5}s infinite` }}
            />
          ))}
        </div>
        <div className="relative mx-auto max-w-3xl [&_.em]:text-on-primary">
          <SplitHeading text={title} className="font-display text-h1" />
          <p className="mx-auto mt-6 max-w-xl text-lg opacity-80" data-reveal style={{ "--d": "200ms" } as React.CSSProperties}>
            {body}
          </p>
          {label && href && (
            <Link
              href={href}
              className="btn-ghost mt-10 border-transparent! bg-on-primary! text-primary!"
              data-reveal
              style={{ "--d": "300ms" } as React.CSSProperties}
            >
              {label}
              <span className="btn-icon bg-primary! text-on-primary!">
                <ArrowUpRight size={16} />
              </span>
            </Link>
          )}
        </div>
        <style>{`@keyframes ripple { 0% { transform: translate(-50%,-50%) scale(.2); opacity: .35 } 100% { transform: translate(-50%,-50%) scale(1.6); opacity: 0 } }`}</style>
      </div>
    </section>
  );
}
