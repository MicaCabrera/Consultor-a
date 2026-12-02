import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
  // app/global-not-found.tsx: one 404 page for both languages' root layouts.
  experimental: { globalNotFound: true },
  // Static media in /public is served with max-age=0 by default, so every
  // visit revalidated the 1.8 MB hero video. Cache it (and the other media)
  // for a day in the browser, refreshed in the background for a week.
  async headers() {
    const media = "public, max-age=86400, stale-while-revalidate=604800";
    const security = [
      { key: "X-Content-Type-Options", value: "nosniff" },
      { key: "X-Frame-Options", value: "DENY" },
      { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
      { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
      {
        key: "Content-Security-Policy",
        value: "frame-ancestors 'none'; base-uri 'self'; object-src 'none'; form-action 'self'",
      },
    ];
    const cached = ["/hero/:path*", "/about/:path*", "/mica-glow.json"].map((source) => ({
      source,
      headers: [{ key: "Cache-Control", value: media }],
    }));
    return [{ source: "/:path*", headers: security }, ...cached];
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
