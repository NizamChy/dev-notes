import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Markdown files are read from /content at build time
  outputFileTracingIncludes: { "/**": ["./content/**/*"] },
};

export default nextConfig;
