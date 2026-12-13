import "server-only";
import { getSettings } from "@/lib/data";
import { SITE_URL } from "@/lib/site-url";
import { baseUrlForDomain, isValidDomain, normalizeDomain } from "./links";

// Domains the admin listed, plus the main site URL's host. Order: the admin's list first.
export async function allowedDomains(): Promise<string[]> {
  const { catalogue } = await getSettings();
  const main = normalizeDomain(new URL(SITE_URL).host);
  const list = catalogue.domains.map(normalizeDomain).filter(isValidDomain);
  return [...new Set([...list, main])];
}

// The site the visitor is on, if it's one of ours; otherwise the main site.
// The Host header is client-controlled, so only listed domains are trusted.
export async function resolveCatalogueDomain(request: Request): Promise<{ domain: string; baseUrl: string }> {
  const raw = request.headers.get("x-forwarded-host")?.split(",")[0] ?? request.headers.get("host") ?? "";
  const host = normalizeDomain(raw);
  const allowed = await allowedDomains();
  const match =
    allowed.find((d) => d === host) ??
    // "www.example.com" ↔ "example.com" are treated as the same site.
    allowed.find((d) => d.replace(/^www\./, "") === host.replace(/^www\./, "")) ??
    (process.env.NODE_ENV !== "production" && /^(localhost|127\.0\.0\.1)(:\d+)?$/.test(host) ? host : null);
  // Keep the exact host the visitor used (incl. www) once it is known to be ours.
  const domain = match ? host : normalizeDomain(new URL(SITE_URL).host);
  return { domain, baseUrl: baseUrlForDomain(domain) };
}
