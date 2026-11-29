import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Markdown files are read from /content at build time
  outputFileTracingIncludes: { "/**": ["./content/**/*"] },
  experimental: {
    // the root layout lives in app/[lang], so app-wide 404s need their own document
    globalNotFound: true,
  },
};

export default nextConfig;
