import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  typescript: {
    ignoreBuildErrors: true,
  },
  // Permanently redirect www to the canonical non-www HTTPS origin.
  // Eliminates "Duplicate without user-selected canonical" in Google Search Console.
  async redirects() {
    return [
      {
        source: "/:path*",
        has: [{ type: "host", value: "www.openschools.space" }],
        destination: "https://openschools.space/:path*",
        permanent: true,
      },
    ];
  },
};

export default nextConfig;
