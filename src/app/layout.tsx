import type { Metadata, Viewport } from "next";
import { getSettings } from "@/lib/data";
import { fontVar, fontVariables } from "@/lib/fonts";
import { absoluteUrl, SITE_URL } from "@/lib/site-url";
import "./globals.css";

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
  const vars = `:root{--bg:${theme.background};--surface:${theme.surface};--fg:${theme.foreground};--muted:${theme.muted};--primary:${theme.primary};--accent:${theme.accent};--radius:${theme.radius}px;--font-heading:${fontVar(theme.fontHeading)};--font-body:${fontVar(theme.fontBody)};color-scheme:${theme.mode}}`;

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
