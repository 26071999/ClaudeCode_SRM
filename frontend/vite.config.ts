import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

const apiPort = process.env.ACCOUNTABLE_API_PORT ?? "8000";
const webPort = Number(process.env.ACCOUNTABLE_WEB_PORT ?? "5173");

export default defineConfig({
  // The e2e server gets its own cache folder, so it can run beside `npm run dev` (Vite locks a cache folder to one dev server).
  cacheDir: process.env.ACCOUNTABLE_VITE_CACHE_DIR ?? "node_modules/.vite",
  plugins: [react(), tailwindcss()],
  // Bundle these at startup, so a cold start never reloads the page mid-load ("504 Outdated Optimize Dep").
  optimizeDeps: {
    include: [
      "react",
      "react-dom/client",
      "react-router",
      "@tanstack/react-query",
      "@tanstack/react-table",
      "recharts",
      "@dnd-kit/core",
      "@dnd-kit/sortable",
      "@dnd-kit/utilities",
      "react-hook-form",
      "@hookform/resolvers/zod",
      "zod",
      "radix-ui",
      "sonner",
      "lucide-react",
      "date-fns",
      "clsx",
      "tailwind-merge",
      "openapi-fetch",
    ],
  },
  server: {
    // Local machine only. Chrome reaches "localhost" through 127.0.0.1 as well.
    host: "127.0.0.1",
    port: webPort,
    strictPort: true,
    proxy: {
      "/api": { target: `http://127.0.0.1:${apiPort}`, changeOrigin: false },
    },
  },
  test: {
    environment: "jsdom",
    globals: true,
    setupFiles: ["./src/test-setup.ts"],
    include: ["src/**/*.test.{ts,tsx}"],
    css: false,
    coverage: {
      provider: "v8",
      include: ["src/**/*.{ts,tsx}"],
      // Tests and generated API types are not code to cover.
      exclude: ["src/**/*.test.{ts,tsx}", "src/test-setup.ts", "src/test/**", "src/lib/api-types.ts"],
      thresholds: { lines: 80, statements: 80, functions: 80, branches: 80 },
    },
  },
});
