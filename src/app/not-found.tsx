import Link from "next/link";

export default function NotFound() {
  return (
    <main className="grid min-h-dvh place-items-center px-6 text-center">
      <div>
        <p className="text-gradient font-display text-[clamp(6rem,20vw,14rem)] font-semibold leading-none opacity-40">404</p>
        <h1 className="font-display text-4xl">This page has drifted <span className="em">away</span></h1>
        <p className="mt-4 text-muted">The page you are looking for doesn&apos;t exist or was moved.</p>
        <div className="mt-8 flex justify-center gap-3">
          <Link href="/" className="btn-primary">
            Back home
          </Link>
          <Link href="/products" className="btn-ghost">
            Browse products
          </Link>
        </div>
      </div>
    </main>
  );
}
