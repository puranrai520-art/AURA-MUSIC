import type { NextConfig } from "next";

const isStaticExport = process.env.STATIC_EXPORT === "true";

const cspDirectives = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline' 'unsafe-eval' https://www.youtube.com https://s.ytimg.com",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https://*.audius.co https://*.mzstatic.com https://*.dzcdn.net https://i.ytimg.com https://*.jamendo.com https://*.usercontent.audius.co https://lh3.googleusercontent.com https://*",
  "media-src 'self' blob: data: https://*.audius.co https://*.jamendo.com https://audio-ssl.itunes.apple.com https://*",
  "connect-src 'self' https://api.audius.co https://*.audius.co https://api.jamendo.com https://lrclib.net https://itunes.apple.com",
  "frame-src https://www.youtube.com https://www.youtube-nocookie.com",
  "font-src 'self' data:",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join("; ");

const nextConfig: NextConfig = {
  ...(isStaticExport ? { output: "export" } : {}),
  poweredByHeader: false,
  images: {
    unoptimized: true,
  },
  ...(!isStaticExport
    ? {
        async headers() {
          return [
            {
              source: "/(.*)",
              headers: [
                { key: "Content-Security-Policy", value: cspDirectives },
                { key: "X-Frame-Options", value: "DENY" },
                { key: "X-Content-Type-Options", value: "nosniff" },
                { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
                {
                  key: "Permissions-Policy",
                  value: "camera=(), geolocation=(), payment=(), usb=()",
                },
                { key: "X-XSS-Protection", value: "1; mode=block" },
              ],
            },
          ];
        },
      }
    : {}),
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
