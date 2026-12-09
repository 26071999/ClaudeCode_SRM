// PreToolUse guard for the `ui-check` subagent (wired in .claude/agents/ui-check.md frontmatter), on every Playwright MCP tool.
// - Screenshots and snapshots may only be saved inside .playwright-mcp/ (git-ignored): a plain file name, or a path
//   under .playwright-mcp/, with no `..` and no absolute path.
// - Tools that type, upload, drag or run code are refused, and clicks on buttons that save or delete are refused,
//   so the agent can't change app data.
// - browser_evaluate may only read: no fetch, no assignments, no clicks or submits.
// A refused call exits with code 2; Claude Code shows stderr to the agent and skips the call.
import { readFileSync } from "node:fs";

const PREFIX = "mcp__playwright__";
const REFUSED_TOOLS = new Set([
  "browser_run_code_unsafe",
  "browser_file_upload",
  "browser_fill_form",
  "browser_type",
  "browser_select_option",
  "browser_drag",
  "browser_drop",
]);
const RISKY_CLICK = /\b(delete|remove|save|submit|confirm|create|add|update|reset|log|mark|done|send|move|won|lost)\b/i;
const EVALUATE_WRITES = [
  /\bfetch\s*\(/,
  /XMLHttpRequest|sendBeacon|WebSocket/,
  /\.(click|submit|remove|requestSubmit|dispatchEvent|setAttribute|removeAttribute|append\w*|insert\w*|replace\w*)\s*\(/,
  /(localStorage|sessionStorage|indexedDB|document\.cookie)/,
  /[^=!<>+\-*/%&|^]=(?![=>])/, // plain assignment (not ==, ===, =>, <=, >=)
  /\+\+|--|[+\-*/%&|^]=/,
];

function refuse(message) {
  process.stderr.write(`Blocked by the ui-check guard: ${message}`);
  process.exit(2);
}

function checkFilename(filename) {
  if (filename === undefined || filename === "") return null;
  const path = String(filename).replace(/\\/g, "/");
  if (path.startsWith("/") || /^[a-zA-Z]:/.test(path) || path.split("/").includes("..")) {
    return "save screenshots with a plain file name inside .playwright-mcp/ (no absolute path, no `..`).";
  }
  if (path.includes("/") && !path.startsWith(".playwright-mcp/")) {
    return "screenshots may only be saved inside .playwright-mcp/.";
  }
  return null;
}

function checkTool(tool, input) {
  if (REFUSED_TOOLS.has(tool)) return `\`${tool}\` can change the page or the data; ui-check only looks.`;
  const fileProblem = checkFilename(input.filename);
  if (fileProblem) return fileProblem;
  if (tool === "browser_click" && RISKY_CLICK.test(String(input.element ?? ""))) {
    return `clicking "${input.element}" could change app data. Open menus, dropdowns and popovers only.`;
  }
  if (tool === "browser_press_key" && String(input.key ?? "").toLowerCase() === "enter") {
    return "Enter can submit a form; use Escape to close things.";
  }
  if (tool === "browser_evaluate") {
    const code = String(input.function ?? "");
    if (EVALUATE_WRITES.some((re) => re.test(code))) {
      return "browser_evaluate may only read values (computed styles, sizes), never change the page or call the API.";
    }
  }
  return null;
}

let payload;
try {
  payload = JSON.parse(readFileSync(0, "utf8"));
} catch {
  refuse("could not read the hook input.");
}
const tool = String(payload.tool_name ?? "").replace(PREFIX, "");
const problem = checkTool(tool, payload.tool_input ?? {});
if (problem) refuse(problem);
process.exit(0);
