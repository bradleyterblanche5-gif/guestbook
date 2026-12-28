import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  async rewrites() {
    return [
      {
        source: "/entries/:slug",
        has: [{ type: "query", key: "format", value: "md" }],
        destination: "/entries/:slug/md",
      },
      {
        source: "/entries/:slug",
        has: [{ type: "query", key: "format", value: "json" }],
        destination: "/entries/:slug/json",
      },
    ];
  },
};

export default nextConfig;
