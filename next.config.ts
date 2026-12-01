import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Permite abrir o site pelo IP da rede (ex.: celular/outro PC em http://192.168.x.x:3000).
  allowedDevOrigins: ["192.168.15.8"],
  experimental: {
    serverActions: {
      // Prints do editor (até 2 JPEGs reduzidos) entram no body da server action.
      bodySizeLimit: "4mb",
    },
  },
};

export default nextConfig;
