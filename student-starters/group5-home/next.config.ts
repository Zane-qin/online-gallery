import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  turbopack: { root: process.cwd() },
  distDir: process.env.BUILD_DIST_DIR || (process.env.NODE_ENV === "development" ? ".next-dev" : ".next"),
  allowedDevOrigins: ["127.0.0.1", "localhost"],
  images: { formats: ["image/avif", "image/webp"] },
};

export default nextConfig;
