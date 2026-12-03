import { chromium } from "@playwright/test";
import { readdirSync, statSync } from "fs";
import { join } from "path";
import { pathToFileURL } from "url";
const root = process.argv[2];
const only = process.argv[3];
const browser = await chromium.launch({ channel: "chrome" });
const page = await browser.newPage({ viewport: { width: 1536, height: 960 }, deviceScaleFactor: 1 });
const errors = [];
page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
page.on("pageerror", (e) => errors.push(e.message));
for (const dir of readdirSync(root)) {
  const full = join(root, dir);
  if (!statSync(full).isDirectory() || dir === "shared" || (only && dir !== only)) continue;
  for (const f of readdirSync(full).filter((f) => f.endsWith(".html"))) {
    await page.goto(pathToFileURL(join(full, f)).href, { waitUntil: "networkidle" });
    await page.evaluate(() => document.fonts.ready);
    const out = join(full, f.replace(".html", ".png"));
    await page.screenshot({ path: out, fullPage: true });
    console.log("saved", out);
  }
}
console.log(errors.length ? "ERRORS:\n" + errors.join("\n") : "no console errors");
await browser.close();
