// Shared (server + admin UI): where a catalogue QR code points.

export type HotspotTarget = {
  product?: { slug: string } | null;
  linkPath?: string | null;
};

// "https://example.com" for a bare domain; local hosts use http.
export function baseUrlForDomain(domain: string) {
  const host = normalizeDomain(domain);
  const local = /^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/.test(host);
  return `${local ? "http" : "https"}://${host}`;
}

// Lower-case host[:port], without protocol, path or trailing dot.
export function normalizeDomain(input: string) {
  return input
    .trim()
    .toLowerCase()
    .replace(/^[a-z]+:\/\//, "")
    .replace(/[/?#].*$/, "")
    .replace(/\.$/, "");
}

export function isValidDomain(host: string) {
  return /^(localhost|[a-z0-9]([a-z0-9-]*[a-z0-9])?(\.[a-z0-9]([a-z0-9-]*[a-z0-9])?)+)(:\d{2,5})?$/.test(host);
}

// Full URL for a hotspot on a given site, or null when it has no target.
export function hotspotUrl(target: HotspotTarget, baseUrl: string): string | null {
  const custom = target.linkPath?.trim();
  if (custom) {
    if (/^https?:\/\//i.test(custom)) return custom;
    return `${baseUrl}${custom.startsWith("/") ? "" : "/"}${custom}`;
  }
  if (target.product?.slug) return `${baseUrl}/products/${target.product.slug}`;
  return null;
}
