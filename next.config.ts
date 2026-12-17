import type { NextConfig } from "next";
import { PHASE_PRODUCTION_BUILD } from "next/constants";
import { resolveContentSource } from "./lib/env";

const nextConfig: NextConfig = {
  // Don't advertise the framework in every response.
  poweredByHeader: false,
  experimental: {
    agentFeedback: true,
    serverActions: {
      // Uploads go browser → Vercel Blob directly; actions only carry JSON.
      bodySizeLimit: "1mb",
    },
  },
  images: {
    // CMS uploads (Vercel Blob public stores). Other hosts render unoptimized.
    remotePatterns: [{ protocol: "https", hostname: "*.public.blob.vercel-storage.com" }],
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

export default function config(phase: string): NextConfig {
  if (phase === PHASE_PRODUCTION_BUILD) {
    // Fail the build up front, with every problem listed, instead of
    // deploying dummy content or crashing halfway through prerendering.
    const source = resolveContentSource({ production: true });
    console.log(`\n  Content source: ${source === "firestore" ? "Firestore" : "dummy seed data (ALLOW_SEED_CONTENT=true)"}\n`);
  }
  return nextConfig;
}
