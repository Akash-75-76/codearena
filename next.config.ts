import type { NextConfig } from "next";

const config: NextConfig = {
  // Both load native or WebAssembly files, so they must stay outside the bundle.
  serverExternalPackages: ["quickjs-emscripten", "pg", "@vercel/sandbox"],
  poweredByHeader: false,
  agentRules: false,
  // Vercel only uploads files it can see being imported, and the sandbox loads this one by itself.
  outputFileTracingIncludes: { "/api/submissions": ["./node_modules/@jitl/quickjs-wasmfile-release-sync/dist/*.wasm"] },
  async headers() {
    return [
      {
        source: "/pyodide/:file*",
        headers: [{ key: "Cache-Control", value: "public, max-age=604800" }],
      },
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "X-Frame-Options", value: "DENY" },
        ],
      },
    ];
  },
};

export default config;
