import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
  serverExternalPackages: ["@react-pdf/renderer"],
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  experimental: {
    // Batas body Server Action. 6 MB mencakup upload kop 5 MB di Phase 4 plus overhead form.
    serverActions: { bodySizeLimit: "6mb" },
  },
};

export default nextConfig;
