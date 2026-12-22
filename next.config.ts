import { withMaptilerWorker } from "@maptiler/sdk/next";
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  allowedDevOrigins: [
    "crawlers-ladder-flagman.ngrok-free.dev",
    "*.ngrok-free.dev",
  ],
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
};

export default withMaptilerWorker(nextConfig);
