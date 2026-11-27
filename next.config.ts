import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  experimental: {
    serverActions: {
      // Prints do editor (até 2 JPEGs reduzidos) entram no body da server action.
      bodySizeLimit: "4mb",
    },
  },
};

export default nextConfig;
