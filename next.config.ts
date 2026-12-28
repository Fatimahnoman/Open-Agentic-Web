import type { NextConfig } from "next";

const discoveryCorsHeaders = [
  { key: "Access-Control-Allow-Origin", value: "*" },
  { key: "Access-Control-Allow-Methods", value: "GET, OPTIONS" },
  { key: "Access-Control-Allow-Headers", value: "Content-Type, Accept, Authorization, Idempotency-Key" },
];

const nextConfig: NextConfig = {
  /* config options here */
  experimental: {
    agentFeedback: true,
  },
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  // Cross-site partner agents discover actions/manifests from this origin;
  // CORS on static protocol assets keeps agent-to-agent discovery working on Vercel.
  headers() {
    return [
      {
        source: "/:file(agent-manifest.json|agent-mcp.json|sflyra_labs.network.json|sflyra_labs.hocon|site-actions.js|site-config.json|links.json)",
        headers: discoveryCorsHeaders,
      },
      {
        source: "/.well-known/:path*",
        headers: discoveryCorsHeaders,
      },
      {
        source: "/bridge/:path*",
        headers: discoveryCorsHeaders,
      },
      {
        source: "/runtime/:path*",
        headers: discoveryCorsHeaders,
      },
    ];
  },
};

export default nextConfig;
