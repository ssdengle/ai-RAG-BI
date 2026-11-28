import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Standalone is for Docker self-hosting. Vercel supplies its own runner.
  ...(process.env.VERCEL ? {} : { output: "standalone" as const }),
};

export default nextConfig;
