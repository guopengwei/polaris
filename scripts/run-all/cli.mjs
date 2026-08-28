import { execFile } from "node:child_process";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";

const execFileAsync = promisify(execFile);
export const projectRoot = join(
  dirname(fileURLToPath(import.meta.url)),
  "..",
  "..",
);

export function parseArgs(argv) {
  const result = {};
  for (let index = 0; index < argv.length; index += 1) {
    const raw = argv[index];
    if (!raw?.startsWith("--")) continue;
    const [name, inlineValue] = raw.slice(2).split(/=(.*)/su);
    if (!name) continue;
    if (inlineValue !== undefined && inlineValue !== "") {
      result[name] = inlineValue;
      continue;
    }
    const next = argv[index + 1];
    if (next && !next.startsWith("--")) {
      result[name] = next;
      index += 1;
    } else {
      result[name] = "true";
    }
  }
  return result;
}

export function parseWranglerRows(stdout) {
  const start = stdout.indexOf("[");
  if (start < 0) throw new Error("wrangler_json_output_missing");
  const packets = JSON.parse(stdout.slice(start));
  if (!Array.isArray(packets)) throw new Error("wrangler_json_output_invalid");
  return packets.flatMap((packet) =>
    Array.isArray(packet?.results) ? packet.results : [],
  );
}

export function createWranglerD1Adapter(options = {}) {
  const database = options.database ?? "DB";
  const config = options.config ?? "wrangler.jsonc";
  const remote = options.remote === true;
  const environment = options.environment;
  return {
    async query(sql) {
      const args = [
        "d1",
        "execute",
        database,
        "--json",
        "--command",
        sql,
        remote ? "--remote" : "--local",
        "--config",
        config,
      ];
      if (environment) args.push("--env", environment);
      try {
        const { stdout } = await execFileAsync("wrangler", args, {
          cwd: projectRoot,
          maxBuffer: 10 * 1024 * 1024,
        });
        return parseWranglerRows(stdout);
      } catch (error) {
        const stderr =
          error && typeof error === "object" && "stderr" in error
            ? String(error.stderr).trim()
            : "";
        const stdout =
          error && typeof error === "object" && "stdout" in error
            ? String(error.stdout).trim()
            : "";
        throw new Error(stdout || stderr || "wrangler_d1_execute_failed", {
          cause: error,
        });
      }
    },
  };
}

export function isDirectExecution(moduleUrl) {
  return Boolean(
    process.argv[1] && fileURLToPath(moduleUrl) === resolve(process.argv[1]),
  );
}

export function parseLimit(value, fallback = 100) {
  const parsed = Number.parseInt(value ?? String(fallback), 10);
  return Number.isSafeInteger(parsed)
    ? Math.max(1, Math.min(parsed, 100))
    : fallback;
}
