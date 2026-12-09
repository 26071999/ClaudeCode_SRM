import { expect, type Locator, type Page } from "@playwright/test";

/** A short unique suffix, so specs don't trip over each other's records in the shared test database. */
export const uid = () => Math.random().toString(36).slice(2, 7);

export async function api<T>(page: Page, path: string): Promise<T> {
  const res = await page.request.get(path);
  expect(res.ok(), `${path} answered ${res.status()}`).toBeTruthy();
  return res.json();
}

export const drawer = (page: Page) => page.getByRole("dialog");

/** Drag with real mouse moves in small steps, which is what dnd-kit's pointer sensor listens to. */
export async function drag(page: Page, from: Locator, to: Locator, opts: { offsetY?: number } = {}) {
  await from.scrollIntoViewIfNeeded();
  const a = (await from.boundingBox())!;
  const b = (await to.boundingBox())!;
  const sx = a.x + a.width / 2;
  const sy = a.y + 20;
  const tx = b.x + b.width / 2;
  const ty = b.y + (opts.offsetY ?? 10);
  await page.mouse.move(sx, sy);
  await page.mouse.down();
  await page.mouse.move(sx + 8, sy + 8, { steps: 2 });
  await page.mouse.move(tx, ty, { steps: 15 });
  await page.waitForTimeout(150);
  await page.mouse.move(tx, ty + 2, { steps: 2 });
}

export async function drop(page: Page) {
  await page.mouse.up();
}

export const card = (page: Page, name: string) => page.getByTestId("deal-card").filter({ hasText: name });
export const column = (page: Page, stage: string) => page.getByTestId(`column-${stage}`);
export const columnCards = (page: Page, stage: string) => column(page, stage).getByTestId("deal-card");

export async function cardNames(page: Page, stage: string) {
  return (await columnCards(page, stage).allInnerTexts()).map((t) => t.split("\n")[0]);
}

/** Read "$1,234" as a number. */
export const dollars = (text: string | null) => Number((text ?? "").replace(/[^0-9.-]/g, ""));

export const topBar = (page: Page) => page.locator("main > header");
export const sidebar = (page: Page) => page.getByRole("navigation", { name: "Main" });
