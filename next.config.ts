import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  // Data is live and per-user (demo store + cookies), so classic dynamic rendering is simpler here.
  cacheComponents: false,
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
