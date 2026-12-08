import Script from "next/script";
import { Suspense } from "react";
import Footer from "@/components/site/Footer";
import Header from "@/components/site/Header";
import RevealObserver from "@/components/site/RevealObserver";
import SmoothScroll from "@/components/site/SmoothScroll";
import { getSettings } from "@/lib/data";

export default async function SiteLayout({ children }: LayoutProps<"/">) {
  const { brand, theme, seo, contact } = await getSettings();
  const ga = /^G-[A-Z0-9]+$/.test(seo.gaMeasurementId) ? seo.gaMeasurementId : null;
  return (
    <div className={theme.grain ? "grain" : undefined}>
      <Suspense fallback={null}>
        <SmoothScroll enabled={theme.smoothScroll} />
      </Suspense>
      <RevealObserver />
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[80] focus:rounded-full focus:bg-primary focus:px-4 focus:py-2 focus:text-on-primary">
        Skip to content
      </a>
      <Header siteName={brand.siteName} logoUrl={brand.logoUrl} phone={contact.phone} email={contact.email} />
      <main id="main">{children}</main>
      <Footer />
      {ga && (
        <>
          <Script src={`https://www.googletagmanager.com/gtag/js?id=${ga}`} strategy="afterInteractive" />
          <Script id="ga" strategy="afterInteractive">
            {`window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments)}gtag('js',new Date());gtag('config','${ga}');`}
          </Script>
        </>
      )}
    </div>
  );
}
