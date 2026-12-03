import { chromium } from "@playwright/test";
import { pathToFileURL, fileURLToPath } from "url";
const dir = fileURLToPath(new URL("./d-final/", import.meta.url)).split("\\").join("/");
const url = (f) => pathToFileURL(dir + f).href;
const browser = await chromium.launch({ channel: "chrome" });
const ctx = await browser.newContext({ viewport: { width: 1536, height: 960 } });
const page = await ctx.newPage();
const errors = [];
page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
page.on("pageerror", (e) => errors.push(e.message));
const check = (name, ok, got) => console.log(`${ok ? "PASS" : "FAIL"}  ${name}${ok ? "" : "  (got: " + got + ")"}`);
const tile = (label) => page.locator(".bt", { hasText: label }).locator(".bt-num").innerText();
const colCount = (stage) => page.locator(`#${stage} .col-title .n`).innerText();

await page.goto(url("dashboard.html")); await page.evaluate(() => document.fonts.ready);
check("dashboard open pipeline", (await tile("Open pipeline")) === "$612,400", await tile("Open pipeline"));
check("dashboard has pie chart", (await page.locator(".pie .slice").count()) === 5, await page.locator(".pie .slice").count());
check("pie total", (await page.locator("#pie-v").textContent()) === "$388k", await page.locator("#pie-v").textContent());
await page.locator(".pie-legend li").first().hover();
check("pie hover shows slice", (await page.locator("#pie-k").textContent()) === "Healthcare", await page.locator("#pie-k").textContent());

// 1. Rail navigation
await page.locator(".rail a", { hasText: "Pipeline" }).click();
check("rail Pipeline navigates", page.url().endsWith("pipeline.html"), page.url());
await page.locator(".rail a", { hasText: "Deals" }).click();
check("unbuilt page shows toast", await page.locator(".toast", { hasText: "not part of this mockup" }).isVisible(), "no toast");

// 2. Drag Analytics seats (Proposal) to the top of Negotiation
await page.locator(".card", { hasText: "Analytics seats" }).dragTo(page.locator("#negotiation .card").first(), { targetPosition: { x: 40, y: 5 } });
check("drag changes column counts", (await colCount("proposal")) === "4" && (await colCount("negotiation")) === "5", `${await colCount("proposal")}/${await colCount("negotiation")}`);
check("dropped at top of column", (await page.locator("#negotiation .card").first().innerText()).includes("Analytics seats"), await page.locator("#negotiation .card").first().innerText());
check("probability reset to 80%", (await page.locator(".card", { hasText: "Analytics seats" }).innerText()).includes("80%"), "");

// 3. Drag Enterprise renewal to Won
await page.locator(".card", { hasText: "Enterprise renewal" }).dragTo(page.locator("#won .cards"), { targetPosition: { x: 40, y: 5 } });
check("won column now 7", (await colCount("won")) === "7", await colCount("won"));

// 4. Keyboard: move Patient portal right one column
await page.locator(".card", { hasText: "Patient portal" }).focus();
await page.keyboard.press("Space"); await page.keyboard.press("ArrowRight"); await page.keyboard.press("Space");
check("keyboard move to Proposal", (await page.locator("#proposal .card", { hasText: "Patient portal" }).count()) === 1, "");

// 5. Search
await page.fill("#search", "harbor");
const visible = await page.locator(".card:visible").count();
check("search filters cards", visible === 4, visible);
await page.fill("#search", "");

// 6. Add deal with the drawer, validation first
await page.locator("#qualified [data-add]").click();
await page.locator("#deal-form button[type=submit]").click();
check("validation message", await page.locator('[data-err="name"]').innerText() === "Give the deal a name", await page.locator('[data-err="name"]').innerText());
await page.fill('#deal-form [name="name"]', "Warehouse robots");
await page.selectOption('#deal-form [name="org"]', "Ironbridge Manufacturing");
await page.fill('#deal-form [name="value"]', "35000");
await page.screenshot({ path: dir + "pipeline-add-deal.png" });
await page.locator("#deal-form button[type=submit]").click();
check("new deal at top of Qualified", (await page.locator("#qualified .card").first().innerText()).includes("Warehouse robots"), "");

// 7. Back to the dashboard: figures follow the board
await page.locator(".rail a", { hasText: "Dashboard" }).click();
check("rail Dashboard navigates", page.url().endsWith("dashboard.html"), page.url());
check("won this month includes Enterprise renewal", (await tile("Won this month")) === "$96,200", await tile("Won this month"));
check("open pipeline updated", (await tile("Open pipeline")) === "$599,400", await tile("Open pipeline"));
check("pie total grew", (await page.locator("#pie-v").textContent()) === "$436k", await page.locator("#pie-v").textContent());
check("stage event in recent activity", (await page.locator(".act").first().innerText()).includes("Moved from"), await page.locator(".act").first().innerText());

// 8. Follow-up done
await page.locator(".fu .check").first().click();
await page.waitForTimeout(500);
check("overdue tile drops to 4", (await tile("Follow-ups overdue")) === "4", await tile("Follow-ups overdue"));

// 9. Tile and share-bar navigation
await page.locator(".bt", { hasText: "Won this month" }).click();
check("tile opens pipeline at Won", page.url().endsWith("pipeline.html#won"), page.url());
await page.goBack();
await page.locator(".share div").nth(2).click();
check("share bar opens pipeline at stage", page.url().endsWith("pipeline.html#proposal"), page.url());

console.log("saved:", await page.evaluate(() => JSON.parse(localStorage.getItem("accountable-mockup-d")).deals.filter(d => ["won"].includes(d.stage) && d.close >= "2026-12-01").map(d => d.name + " " + d.value).join(", ")));
console.log(errors.length ? "ERRORS:\n" + errors.join("\n") : "no console errors");

// Hover screenshot on a fresh state
await page.goto(url("dashboard.html")); await page.evaluate(() => localStorage.clear()); await page.reload();
await page.evaluate(() => document.fonts.ready);
await page.locator(".pie-legend li").nth(1).hover();
const line = page.locator('.chart[data-kind="line"] svg'); const box = await line.boundingBox();
await page.mouse.move(box.x + box.width * 0.82, box.y + 100);
await page.waitForTimeout(300);
await page.screenshot({ path: dir + "dashboard-hover.png", clip: { x: 88, y: 480, width: 1448, height: 420 } });
await browser.close();
