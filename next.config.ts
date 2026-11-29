import type { NextConfig } from "next";

import { securityHeaderOptionsFromEnv, securityHeaders } from "./src/lib/security/headers";

// Computed when the config loads (build and dev); rebuild after changing
// AVATAR_PROVIDER/SIMLI_* or CSP_CONNECT_SRC_EXTRA.
const SECURITY_HEADERS = securityHeaders(securityHeaderOptionsFromEnv(process.env));

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  poweredByHeader: false,
  // The dev-only route indicator can cover controls on phone-sized E2E runs.
  devIndicators: process.env.PLAYWRIGHT === "1" ? false : { position: "bottom-left" },
  partialPrefetching: true,
  async headers() {
    return [{ source: "/:path*", headers: SECURITY_HEADERS }];
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
