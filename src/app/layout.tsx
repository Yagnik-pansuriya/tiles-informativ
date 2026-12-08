import type { Metadata, Viewport } from "next";
import { getSettings } from "@/lib/data";
import { fontVar, fontVariables } from "@/lib/fonts";
import { absoluteUrl, SITE_URL } from "@/lib/site-url";
import "./globals.css";

// Black or white text, whichever reads better on the brand colour.
function readableOn(hex: string) {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.42 ? "#111111" : "#ffffff";
}

const REVEAL_BOOT =
  "document.documentElement.classList.add('js');setTimeout(function(){if(!window.__revealReady)document.documentElement.classList.remove('js')},4000)";

export async function generateMetadata(): Promise<Metadata> {
  const { seo, brand } = await getSettings();
  return {
    metadataBase: new URL(SITE_URL),
    title: { default: seo.defaultTitle, template: seo.titleTemplate.includes("%s") ? seo.titleTemplate : `%s | ${brand.siteName}` },
    description: seo.defaultDescription,
    applicationName: brand.siteName,
    keywords: seo.keywords.split(",").map((k) => k.trim()).filter(Boolean),
    openGraph: { siteName: brand.siteName, type: "website", images: seo.ogImage ? [absoluteUrl(seo.ogImage)!] : undefined },
    icons: brand.faviconUrl ? { icon: brand.faviconUrl } : undefined,
    robots: seo.allowIndexing ? undefined : { index: false, follow: false },
    verification: {
      google: seo.googleVerification || undefined,
      other: seo.bingVerification ? { "msvalidate.01": seo.bingVerification } : undefined,
    },
  };
}

export async function generateViewport(): Promise<Viewport> {
  const { theme } = await getSettings();
  return { themeColor: theme.background, colorScheme: theme.mode };
}

export default async function RootLayout({ children }: LayoutProps<"/">) {
  const { theme } = await getSettings();
  const vars = `:root{--bg:${theme.background};--surface:${theme.surface};--fg:${theme.foreground};--muted:${theme.muted};--primary:${theme.primary};--on-primary:${readableOn(theme.primary)};--accent:${theme.accent};--radius:${theme.radius}px;--font-heading:${fontVar(theme.fontHeading)};--font-body:${fontVar(theme.fontBody)};color-scheme:${theme.mode}}`;

  return (
    <html lang="en" className={fontVariables} suppressHydrationWarning>
      <head>
        <style dangerouslySetInnerHTML={{ __html: vars }} />
        {/* Marks JS as available before paint so reveals start hidden; un-hides if the app never boots. */}
        <script dangerouslySetInnerHTML={{ __html: REVEAL_BOOT }} />
      </head>
      <body className="min-h-dvh">{children}</body>
    </html>
  );
}
