// Author: @mabae / ahura
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  poweredByHeader: false,
  reactStrictMode: true,
  productionBrowserSourceMaps: false,
  devIndicators: false,
  transpilePackages: ["@shiftery/contracts"],
  images: {
    dangerouslyAllowSVG: false,
    remotePatterns: [
      {
        protocol: "https",
        hostname: "shifteryadak.com",
        pathname: "/wp-content/uploads/**",
      },
      {
        protocol: "https",
        hostname: "api.shifteryadak.com",
        pathname: "/**",
      },
    ],
  },
  experimental: {
    serverActions: {
      allowedOrigins: [
        "127.0.0.1:3000",
        "localhost:3000",
        "test.shifteryadak.ir",
        "shifteryadak.ir",
        "www.shifteryadak.ir",
        "ahura.site",
        "shifteryadak.com",
        "www.shifteryadak.com",
      ],
    },
  },
  async rewrites() {
    const apiBase = (process.env.SHIFTERY_API_BASE_URL || "https://shifteryadak.ir").replace(/\/$/, "");
    return [
      {
        source: "/api/v1/:path*",
        destination: `${apiBase}/api/v1/:path*`,
      },
      {
        source: "/wp-content/:path*",
        destination: "https://shifteryadak.ir/wp-content/:path*",
      },
    ];
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Robots-Tag", value: "noindex, nofollow" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          {
            key: "Permissions-Policy",
            value: "camera=(), microphone=(), geolocation=(), browsing-topics=()",
          },
          {
            key: "Strict-Transport-Security",
            value: "max-age=63072000; includeSubDomains; preload",
          },
        ],
      },
    ];
  },
};

export default nextConfig;
