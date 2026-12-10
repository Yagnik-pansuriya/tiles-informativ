import Image from "next/image";
import Link from "next/link";
import Magnetic from "@/components/site/Magnetic";
import SplitHeading from "@/components/site/SplitHeading";

// Closing call to action: a panel with a slowly rotating gradient border and drifting glows.
export default function Cta({ title, body, label, href, image }: { title: string; body: string; label: string; href: string; image?: string }) {
  return (
    <section className="container-x py-20">
      <div
        className="relative rounded-[calc(var(--radius)*1.6)] p-px"
        style={{ background: "conic-gradient(from var(--angle), transparent 0 55%, var(--primary) 70%, var(--accent) 80%, transparent 95%)", animation: "border-spin 7s linear infinite" }}
        data-reveal="scale"
      >
        <div className="relative overflow-hidden rounded-[calc(var(--radius)*1.6)] bg-bg px-6 py-24 text-center md:px-16 md:py-36">
          {image && <Image src={image} alt="" fill sizes="100vw" className="object-cover opacity-25" />}
          <div aria-hidden className="aura -left-20 -top-20 h-80 w-80" style={{ background: "color-mix(in oklab, var(--primary) 40%, transparent)" }} />
          <div aria-hidden className="aura -bottom-24 -right-16 h-96 w-96" style={{ background: "color-mix(in oklab, var(--accent) 35%, transparent)", animationDelay: "-8s" }} />
          <div className="relative mx-auto max-w-3xl">
            <p className="chip mx-auto" data-reveal>
              Experience centre
            </p>
            <SplitHeading text={title} className="font-display text-h1 mt-6" />
            <p className="mx-auto mt-6 max-w-xl text-fg/75" data-reveal="blur" style={{ "--d": "200ms" } as React.CSSProperties}>
              {body}
            </p>
            {label && href && (
              <div className="mt-10" data-reveal style={{ "--d": "300ms" } as React.CSSProperties}>
                <Magnetic strength={0.4}>
                  <Link href={href} className="btn-primary !px-9 !py-5 text-base">
                    {label} <span aria-hidden>→</span>
                  </Link>
                </Magnetic>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
