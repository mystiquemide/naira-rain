import type { NextConfig } from "next";

const prod = process.env.NODE_ENV === "production";

// Scripts and styles need 'unsafe-inline' because Next.js inlines its bootstrap and font styles.
const csp = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "font-src 'self' data:",
  "connect-src 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join("; ");

const config: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  serverExternalPackages: ["pg"],
  // One canonical domain, so link previews and search results don't split
  async redirects() {
    return [
      {
        source: "/:path*",
        has: [{ type: "host", value: "nairarain.vps2.midelabs.xyz" }],
        destination: "https://nairarain.midelabs.xyz/:path*",
        permanent: true,
      },
    ];
  },
  async headers() {
    if (!prod) return [];
    return [
      {
        source: "/:path*",
        headers: [
          { key: "Strict-Transport-Security", value: "max-age=31536000; includeSubDomains" },
          { key: "Content-Security-Policy", value: csp },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
        ],
      },
    ];
  },
};

export default config;
