// PreToolUse guard for the `reviewer` subagent (wired in .claude/agents/reviewer.md).
// Makes "read-only" a rule instead of a request: Bash may only run read commands from an allowlist, and no tool
// may touch a .env file. A refused call exits with code 2; Claude Code shows stderr to the agent and skips the call.
import { readFileSync } from "node:fs";

const READ_COMMANDS = new Set(["cat", "head", "tail", "ls", "wc", "grep", "rg", "find", "sed", "cd", "pwd", "echo"]);
const GIT_READ = new Set(["diff", "log", "show", "status", "merge-base", "ls-files", "blame", "rev-parse", "branch"]);
const GIT_BRANCH_FLAGS = new Set(["--show-current", "-a", "-r", "-v", "-vv", "--list"]);
const FIND_WRITES = new Set([
  "-delete",
  "-exec",
  "-execdir",
  "-ok",
  "-okdir",
  "-fprint",
  "-fprint0",
  "-fprintf",
  "-fls",
]);
const ENV_FILE = /(^|[\\/\s"'=])\.env(\s|$|["'])/;

function refuse(message) {
  process.stderr.write(`Blocked by the read-only guard: ${message}`);
  process.exit(2);
}

/**
 * Splits a shell line into commands (on unquoted ; & | and newlines) and words, honouring quotes.
 * Returns null when the line uses something the guard can't check: a redirect or a command substitution.
 */
function splitCommands(line) {
  const commands = [[]];
  let word = "";
  let quote = null;
  const endWord = () => {
    if (word) commands.at(-1).push(word);
    word = "";
  };
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (quote) {
      if (ch === quote) quote = null;
      else word += ch;
    } else if (ch === "'" || ch === '"') quote = ch;
    else if (ch === "`" || (ch === "$" && line[i + 1] === "(") || ch === ">" || ch === "<") return null;
    else if (";&|\n".includes(ch)) {
      endWord();
      commands.push([]);
    } else if (/\s/.test(ch)) endWord();
    else word += ch;
  }
  endWord();
  return commands.filter((words) => words.length > 0);
}

function checkGit(args) {
  const sub = args.find((arg) => !arg.startsWith("-"));
  if (!GIT_READ.has(sub)) return `\`git ${sub ?? ""}\` is not a read command.`;
  if (args.some((arg) => arg.startsWith("--output") || arg === "-o")) return "`--output` writes a file.";
  const subArgs = args.slice(args.indexOf(sub) + 1);
  if (sub === "branch" && subArgs.some((arg) => !GIT_BRANCH_FLAGS.has(arg))) {
    return "`git branch` may only list branches.";
  }
  return null;
}

function checkCommand([name, ...args]) {
  const base = name.replace(/^.*[\\/]/, "");
  if (base === "git") return checkGit(args);
  if (!READ_COMMANDS.has(base)) return `\`${base}\` is not on the read-only list.`;
  if (base === "find" && args.some((arg) => FIND_WRITES.has(arg))) return "this `find` action writes or runs things.";
  if (base === "rg" && args.some((arg) => arg.startsWith("--pre"))) return "`rg --pre` runs a program.";
  if (base === "sed" && args.some((arg) => /^-[a-zA-Z]*i|^--in-place/.test(arg) || /(^|[;}\s\d/$])w\s*\S/.test(arg))) {
    return "`sed` may only print (no -i, no w).";
  }
  return null;
}

function checkBash(command) {
  const commands = splitCommands(command);
  if (!commands) return "redirects (`>`, `<`) and command substitution are not allowed.";
  for (const words of commands) {
    const problem = checkCommand(words);
    if (problem) return problem;
  }
  return null;
}

let payload;
try {
  payload = JSON.parse(readFileSync(0, "utf8"));
} catch {
  refuse("could not read the hook input.");
}
const input = payload.tool_input ?? {};
if (ENV_FILE.test(JSON.stringify(input))) refuse("`.env` files hold secrets and must not be read.");
if (payload.tool_name === "Bash") {
  const problem = checkBash(String(input.command ?? ""));
  if (problem) refuse(`${problem} The reviewer only reads; report what you need instead.`);
}
process.exit(0);
