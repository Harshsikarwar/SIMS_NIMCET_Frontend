
import type { NextConfig } from "next";

const backendUrl = (
  process.env.BACKEND_URL ||
  process.env.NEXT_PUBLIC_API_URL ||
  "http://127.0.0.1:8000/"
).replace(/\/+$/, "");

const nextConfig: NextConfig = {
  experimental: {
    agentFeedback: true,
    proxyTimeout: 180_000,
    proxyClientMaxBodySize: "20mb",
  },

  cacheComponents: true,
  partialPrefetching: true,
  skipTrailingSlashRedirect: true,

  allowedDevOrigins: [
    "localhost",
    "127.0.0.1",
    '10.213.177.4',
    "jw8w8l2z-3000.inc1.devtunnels.ms",
    "*.devtunnels.ms",
  ],

  async rewrites() {
    return [
      {
        source: "/api/:path*/",
        destination: `${backendUrl}/api/:path*/`,
      },
      {
        source: "/api/:path*",
        destination: `${backendUrl}/api/:path*`,
      },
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
