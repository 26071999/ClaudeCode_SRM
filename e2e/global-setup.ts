import { execFileSync } from "node:child_process";
import path from "node:path";
import { DB_PATH } from "./playwright.config";

// Reseed the e2e database so every run starts from the sample data.
export default function globalSetup() {
  execFileSync("uv", ["run", "python", "-m", "accountable.seed", "--reset"], {
    cwd: path.resolve(__dirname, ".."),
    env: { ...process.env, ACCOUNTABLE_DB_PATH: DB_PATH },
    stdio: "inherit",
  });
}
