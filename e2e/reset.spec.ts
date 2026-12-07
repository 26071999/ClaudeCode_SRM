import { execFileSync } from "node:child_process";
import path from "node:path";
import { expect, test } from "./fixtures";
import { uid } from "./helpers";
import { DB_PATH } from "./playwright.config";

test("the seed command brings back the sample data", async ({ page }) => {
  const name = `Temporary Org ${uid()}`;
  await page.request.post("/api/organizations", { data: { name } });
  await page.goto("/organizations");
  await expect(page.getByRole("row", { name })).toBeVisible();

  execFileSync("uv", ["run", "python", "-m", "accountable.seed", "--reset"], {
    cwd: path.resolve(__dirname, ".."),
    env: { ...process.env, ACCOUNTABLE_DB_PATH: DB_PATH },
  });

  await page.reload();
  await expect(page.getByRole("row", { name: "Harbor Health" })).toBeVisible();
  await expect(page.getByRole("row", { name })).toBeHidden();
  await page.goto("/");
  await expect(page.getByTestId("tile-open")).toHaveText("$612,400");
});
