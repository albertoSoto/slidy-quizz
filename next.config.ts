import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  reactStrictMode: false, // Disable strict mode to prevent double socket connections in development
  
  // Turbopack configuration (stable API)
  turbopack: {
    rules: {
      // External modules that should be transpiled
      "*.node": ["bufferutil", "utf-8-validate"]
    }
  },
  
  // Webpack-specific configuration (will be used when not using Turbopack)
  webpack: (config) => {
    config.externals = [...(config.externals || []), { bufferutil: "bufferutil", "utf-8-validate": "utf-8-validate" }];
    return config;
  },
};

export default nextConfig;
