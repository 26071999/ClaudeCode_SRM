// Runs every test suite, even when an earlier one fails, then prints a summary.
// Exits with 1 if any suite failed, so `npm test` fails too.
import { spawnSync } from "node:child_process";

const suites = [
  ["Unit (Vitest)", "npm run test:unit"],
  ["API (pytest)", "npm run test:api"],
  ["End-to-end (Playwright)", "npm run test:e2e"],
];

const results = suites.map(([name, command]) => {
  console.log(`\n=== ${name}: ${command} ===\n`);
  const started = Date.now();
  const { status } = spawnSync(command, { stdio: "inherit", shell: true });
  return { name, ok: status === 0, seconds: ((Date.now() - started) / 1000).toFixed(1) };
});

console.log("\n=== Summary ===");
for (const r of results) console.log(`${r.ok ? "PASS" : "FAIL"}  ${r.name}  (${r.seconds}s)`);
const failed = results.filter((r) => !r.ok).length;
console.log(failed ? `\n${failed} suite(s) failed.` : "\nAll suites passed.");
process.exit(failed ? 1 : 0);
