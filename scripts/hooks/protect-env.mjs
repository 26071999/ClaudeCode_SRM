// Claude Code "PreToolUse" hook: refuses any edit to a .env file (it holds local secrets).
// Covers the file tools by their path, and Bash/PowerShell commands that write to a .env file.
import { readFileSync } from "node:fs";
import { basename } from "node:path";

/** The hook's JSON payload arrives on stdin. */
function readPayload() {
  try {
    return JSON.parse(readFileSync(0, "utf8"));
  } catch {
    return {};
  }
}

// ".env" itself, but not templates such as ".env.example".
const isEnvFile = (path) => basename(String(path).replace(/\\/g, "/")) === ".env";

// A shell command that writes, moves, copies over or deletes a .env file. ".env" must stand as a path
// (".env", "backend/.env", "'.env'"), so a command that only mentions it in other text, such as
// "`.env`" inside a sed expression, is not refused.
const ENV_PATH = String.raw`(?:^|[\s"'=/\\])\.env(?=$|[\s"';|&)])`;
const WRITERS = "tee|mv|cp|rm|del|sed\\s+-i|Set-Content|Add-Content|Out-File|Remove-Item|Clear-Content|New-Item|Move-Item|Copy-Item";
const ENV_WRITE = new RegExp(
  String.raw`>{1,2}\s*["']?(?:[^\s"'|;&]*[/\\])?\.env(?=$|[\s"';|&)])|\b(?:${WRITERS})\b[^|;&]*${ENV_PATH}`,
  "i",
);

function editsEnv({ tool_name: tool, tool_input: input = {} }) {
  if (["Edit", "Write", "MultiEdit"].includes(tool)) return isEnvFile(input.file_path ?? "");
  if (tool === "NotebookEdit") return isEnvFile(input.notebook_path ?? "");
  if (tool === "Bash" || tool === "PowerShell") return ENV_WRITE.test(input.command ?? "");
  return false;
}

if (editsEnv(readPayload())) {
  process.stdout.write(
    JSON.stringify({
      hookSpecificOutput: {
        hookEventName: "PreToolUse",
        permissionDecision: "deny",
        permissionDecisionReason: "Editing .env is blocked by a project hook: it holds local secrets. Ask the user to change it.",
      },
    }),
  );
}
