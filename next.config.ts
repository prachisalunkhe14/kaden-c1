import type { NextConfig } from "next";

const isProd = process.env.NODE_ENV === "production";

const nextConfig: NextConfig = {
  output: "export",
  trailingSlash: true,
  basePath: isProd ? "/kaden-c1" : undefined,
  assetPrefix: isProd ? "/kaden-c1" : undefined,
  images: {
    unoptimized: true,
  },
};

export default nextConfig;
