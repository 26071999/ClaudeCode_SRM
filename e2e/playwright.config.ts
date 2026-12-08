import path from "node:path";
import { defineConfig } from "@playwright/test";

// The e2e run has its own ports and database, so it can run beside `npm run dev` (concern 15).
const root = path.resolve(__dirname, "..");
export const API_PORT = 8001;
export const WEB_PORT = 5174;
export const DB_PATH = path.join(root, "e2e", ".data", "test.db");

export default defineConfig({
  testDir: ".",
  testMatch: "*.spec.ts",
  globalSetup: "./global-setup.ts",
  fullyParallel: false,
  workers: 1,
  retries: 0,
  // CI also writes an HTML report (playwright-report/), uploaded when the run fails.
  reporter: process.env.CI
    ? [["list"], ["html", { open: "never", outputFolder: path.join(root, "playwright-report") }]]
    : [["list"]],
  timeout: 30_000,
  use: {
    baseURL: `http://127.0.0.1:${WEB_PORT}`,
    channel: "chrome",
    viewport: { width: 1536, height: 960 },
    trace: "retain-on-failure",
  },
  projects: [{ name: "chrome", use: { channel: "chrome" } }],
  webServer: [
    {
      command: `uv run uvicorn accountable.main:app --host 127.0.0.1 --port ${API_PORT}`,
      cwd: root,
      url: `http://127.0.0.1:${API_PORT}/api/health`,
      env: { ACCOUNTABLE_DB_PATH: DB_PATH },
      reuseExistingServer: false,
      timeout: 120_000,
    },
    {
      command: "npm run dev -w frontend",
      cwd: root,
      url: `http://127.0.0.1:${WEB_PORT}`,
      env: {
        ACCOUNTABLE_API_PORT: String(API_PORT),
        ACCOUNTABLE_WEB_PORT: String(WEB_PORT),
        ACCOUNTABLE_VITE_CACHE_DIR: "node_modules/.vite-e2e",
      },
      reuseExistingServer: false,
      timeout: 120_000,
    },
  ],
});
