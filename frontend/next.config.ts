import path from "node:path";
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  devIndicators: false,
  typescript: {
    // Type errors are caught by `npm run typecheck` in CI; keep this strict.
    ignoreBuildErrors: false,
  },
  turbopack: {
    // frontend/ is its own workspace with its own lockfile, separate from the
    // root Hardhat package's lockfile, but it imports read-only contract
    // artifacts from ../shared — the root must stay one level up so Turbopack
    // can still resolve those cross-directory imports.
    root: path.join(__dirname, ".."),
  },
};

export default nextConfig;
