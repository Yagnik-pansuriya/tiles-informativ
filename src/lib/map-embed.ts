// Turns whatever the admin pasted into the "Google Maps" field into a URL that can be shown in an <iframe>.
// Accepts: the embed URL, the whole <iframe …> code, or a normal Google Maps link. Google refuses to show
// normal links (and short maps.app.goo.gl links) inside a frame, so those become a search embed instead,
// using the place in the link, or the address when the link has none.
export function mapEmbedSrc(raw: string, address: string): string | null {
  let value = raw.trim();
  if (!value) return null;

  // Whole <iframe src="…"> code pasted.
  const src = value.match(/src\s*=\s*["']([^"']+)["']/i);
  if (src) value = src[1].replace(/&amp;/g, "&");

  let url: URL;
  try {
    url = new URL(value.startsWith("//") ? `https:${value}` : value);
  } catch {
    // Not a URL at all: treat it as a place name.
    return searchEmbed(value);
  }

  const host = url.hostname.replace(/^www\./, "");
  const isGoogle = /(^|\.)google\.[a-z.]+$/.test(host) || host === "maps.google.com";
  if (isGoogle && (url.pathname.startsWith("/maps/embed") || url.searchParams.get("output") === "embed")) {
    return url.toString();
  }

  if (isGoogle) {
    // ?q=… / ?query=…
    const q = url.searchParams.get("q") || url.searchParams.get("query");
    if (q) return searchEmbed(q);
    // /maps/place/Some+Place/@lat,lng,…
    const place = url.pathname.match(/\/maps\/place\/([^/]+)/);
    if (place) return searchEmbed(decodeURIComponent(place[1].replace(/\+/g, " ")));
    const at = url.pathname.match(/@(-?\d+\.\d+),(-?\d+\.\d+)/);
    if (at) return searchEmbed(`${at[1]},${at[2]}`);
  }

  // Short links and anything else can't be framed or read: fall back to the address.
  const fallback = address.replace(/\s*\n\s*/g, ", ").trim();
  return fallback ? searchEmbed(fallback) : null;
}

function searchEmbed(query: string) {
  return `https://maps.google.com/maps?q=${encodeURIComponent(query)}&z=15&output=embed`;
}

// Link that opens the location in Google Maps (new tab).
export function mapOpenHref(raw: string, address: string) {
  const v = raw.trim();
  if (/^https?:\/\//i.test(v) && !/\/maps\/embed|output=embed/.test(v)) return v;
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address.replace(/\s*\n\s*/g, ", "))}`;
}

// The showroom buttons originally used the contact page as their destination.
// Keep custom destinations and other contact actions (such as quote requests).
export function showroomLink(
  { ctaLabel, ctaHref }: { ctaLabel: string; ctaHref: string },
  { mapEmbedUrl, address }: { mapEmbedUrl: string; address: string },
) {
  if (!/^\/contact\/?$/.test(ctaHref) || !/\bshowroom\b/i.test(ctaLabel) || (!address.trim() && !mapEmbedUrl.trim())) {
    return { href: ctaHref };
  }
  return { href: mapOpenHref(mapEmbedUrl, address), target: "_blank", rel: "noopener noreferrer" };
}
