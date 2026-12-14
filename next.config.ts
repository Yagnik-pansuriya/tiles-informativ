import type { NextConfig } from "next";

const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "SAMEORIGIN" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), interest-cohort=()" },
  // Lets nginx stream Suspense/partial-prerendered responses instead of buffering them.
  { key: "X-Accel-Buffering", value: "no" },
];

const YEAR_CACHE = "public, max-age=31536000, immutable";

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  poweredByHeader: false,
  images: {
    formats: ["image/avif", "image/webp"],
    minimumCacheTTL: 60 * 60 * 24 * 30,
  },
  async headers() {
    return [
      { source: "/:path*", headers: securityHeaders },
      // 3D models are large and only change when re-uploaded under a new name: cache for a year.
      { source: "/:path*.glb", headers: [{ key: "Cache-Control", value: YEAR_CACHE }] },
      { source: "/seed/:path*", headers: [{ key: "Cache-Control", value: YEAR_CACHE }] },
      // The service worker itself must always be revalidated so cache-version bumps reach users.
      { source: "/sw.js", headers: [{ key: "Cache-Control", value: "no-cache" }, { key: "Service-Worker-Allowed", value: "/" }] },
    ];
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
