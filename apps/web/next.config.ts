import type { NextConfig } from "next";
import { buildCsp } from "./src/lib/security/csp";

const isProd = process.env.NODE_ENV === "production";
const isDev = process.env.NODE_ENV === "development";

export function buildSecurityHeaders(options?: {
  isProd?: boolean;
  isDev?: boolean;
  includeCsp?: boolean;
}) {
  const prod = options?.isProd ?? isProd;
  const dev = options?.isDev ?? isDev;

  const headers: { key: string; value: string }[] = [];

  if (options?.includeCsp) {
    headers.push({
      key: "Content-Security-Policy",
      value: buildCsp({ isDev: dev }),
    });
  }

  headers.push(
    {
      key: "X-Content-Type-Options",
      value: "nosniff",
    },
    {
      key: "X-Frame-Options",
      value: "DENY",
    },
    {
      key: "Referrer-Policy",
      value: "strict-origin-when-cross-origin",
    },
    {
      key: "Permissions-Policy",
      value: "camera=(self), microphone=(), geolocation=()",
    },
  );

  if (prod) {
    headers.push({
      key: "Strict-Transport-Security",
      value: "max-age=31536000; includeSubDomains",
    });
  }

  return headers;
}

const nextConfig: NextConfig = {
  turbopack: {
    resolveAlias: {
      canvas: "./src/lib/empty-canvas.ts",
    },
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  async headers() {
    return [
      {
        source: "/api/:path*",
        headers: buildSecurityHeaders({ includeCsp: true }),
      },
      {
        source: "/:path*",
        headers: buildSecurityHeaders({ includeCsp: false }),
      },
    ];
  },
};

export default nextConfig;
