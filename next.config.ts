import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  distDir: process.env.NODE_ENV === "production" ? ".next" : ".build-dev",
  images: { formats: ["image/avif", "image/webp"] },
};

export default nextConfig;
