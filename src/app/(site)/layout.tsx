import Script from "next/script";
import Cursor from "@/components/site/Cursor";
import Footer from "@/components/site/Footer";
import Header from "@/components/site/Header";
import Preloader from "@/components/site/Preloader";
import RevealObserver from "@/components/site/RevealObserver";
import ScrollProgress from "@/components/site/ScrollProgress";
import { getSettings } from "@/lib/data";
import { showroomLink } from "@/lib/map-embed";
import { visibleNavLinks } from "@/lib/settings-schema";

export default async function SiteLayout({ children }: LayoutProps<"/">) {
  const { brand, theme, seo, nav, contact } = await getSettings();
  const links = visibleNavLinks(nav).map(({ href, label }) => ({ href, label }));
  const cta = nav.showCta && nav.ctaLabel && nav.ctaHref ? { ...showroomLink(nav, contact), label: nav.ctaLabel } : null;
  const ga = /^G-[A-Z0-9]+$/.test(seo.gaMeasurementId) ? seo.gaMeasurementId : null;
  return (
    <div className={theme.grain ? "grain" : undefined}>
      <RevealObserver />
      {theme.preloader && <Preloader siteName={brand.siteName} />}
      <ScrollProgress />
      {theme.cursor && <Cursor />}
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[80] focus:rounded-full focus:bg-primary focus:px-4 focus:py-2 focus:text-bg">
        Skip to content
      </a>
      <Header siteName={brand.siteName} logoUrl={brand.logoUrl} links={links} cta={cta} />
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
