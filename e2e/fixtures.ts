import { test as base, expect, type Page } from "@playwright/test";

type Fixtures = {
  /** Console errors matching one of these are expected by the test (for example a forced server failure). */
  allowErrors: RegExp[];
  page: Page;
};

// Every spec uses this page: any console error, or any request that leaves the machine, fails the test.
export const test = base.extend<Fixtures>({
  allowErrors: async ({}, use) => {
    await use([]);
  },
  page: async ({ page, allowErrors }, use) => {
    const problems: string[] = [];
    page.on("console", (msg) => {
      if (msg.type() !== "error") return;
      const text = `${msg.text()} ${msg.location().url}`;
      if (!allowErrors.some((re) => re.test(text))) problems.push(`console error: ${text}`);
    });
    page.on("pageerror", (err) => problems.push(`page error: ${err.message}`));
    page.on("request", (req) => {
      const url = new URL(req.url());
      if (!["http:", "https:", "ws:", "wss:"].includes(url.protocol)) return;
      if (!["127.0.0.1", "localhost"].includes(url.hostname)) problems.push(`outside request: ${req.url()}`);
    });
    await use(page);
    expect(problems, problems.join("\n")).toEqual([]);
  },
});

export { expect };
