import type { NextConfig } from "next";

const isDev = process.env.NODE_ENV === "development";

/** The Supabase project origin (public), when configured. Preview mode has none. */
function supabaseOrigin(): string {
  try {
    return process.env.NEXT_PUBLIC_SUPABASE_URL ? new URL(process.env.NEXT_PUBLIC_SUPABASE_URL).origin : "";
  } catch {
    return "";
  }
}

/**
 * Content-Security-Policy without nonces (pages are prerendered, so a
 * per-request nonce isn't possible; see Next's CSP guide). It allows only:
 * - this app;
 * - Paddle.js: its script (cdn.paddle.com), checkout frame and styles
 *   (*.paddle.com; sandbox and live), and the error reporting Paddle.js
 *   sends to Sentry;
 * - the Supabase project, for browser requests (including recording
 *   uploads to Storage with signed upload URLs);
 * - blob: media, so the upload form can read a picked recording's length
 *   locally (the file isn't sent anywhere for that).
 * The Paddle customer portal is a redirect target, hence form-action.
 */
const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline' https://cdn.paddle.com${isDev ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline' https://*.paddle.com",
  "img-src 'self' data: blob: https://*.paddle.com",
  "font-src 'self' data:",
  "media-src 'self' blob:",
  `connect-src 'self' ${supabaseOrigin()} https://*.paddle.com https://*.ingest.sentry.io${isDev ? " ws: wss:" : ""}`.replace(/\s+/g, " "),
  "frame-src https://*.paddle.com",
  "form-action 'self' https://*.paddle.com",
  "frame-ancestors 'none'",
  "base-uri 'self'",
  "object-src 'none'",
  ...(isDev ? [] : ["upgrade-insecure-requests"]),
].join("; ");

const securityHeaders = [
  { key: "Content-Security-Policy", value: csp },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), browsing-topics=()" },
  ...(isDev ? [] : [{ key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" }]),
];

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  devIndicators: { position: "bottom-right" },
  poweredByHeader: false,
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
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
