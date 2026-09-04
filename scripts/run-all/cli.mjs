import { execFile } from "node:child_process";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";

const execFileAsync = promisify(execFile);
const WRANGLER_RETRY_DELAYS_MS = [1_000, 2_000, 4_000];
const TRANSIENT_WRANGLER_ERROR =
  /wrangler_transient_transport_failure|fetch failed|network|socket|connection reset|econnreset|etimedout|timed out|timeout|\b429\b|\b5\d\d\b|internal error|temporarily unavailable/iu;
export const projectRoot = join(
  dirname(fileURLToPath(import.meta.url)),
  "..",
  "..",
);

function delay(ms) {
  return new Promise((resolveDelay) => setTimeout(resolveDelay, ms));
}

export async function runWranglerOperationWithRetry(operation, options = {}) {
  const sleep = options.sleep ?? delay;
  const retryDelays = options.retryDelays ?? WRANGLER_RETRY_DELAYS_MS;
  for (let attempt = 0; ; attempt += 1) {
    try {
      return await operation();
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      const retryDelay = retryDelays[attempt];
      if (retryDelay === undefined || !TRANSIENT_WRANGLER_ERROR.test(message)) {
        throw error;
      }
      options.onRetry?.(attempt + 1, retryDelay);
      await sleep(retryDelay);
    }
  }
}

export function createWranglerCommandError(
  stdout,
  stderr,
  fallback = "wrangler_command_failed",
) {
  const stdoutText = String(stdout ?? "");
  const stderrText = String(stderr ?? "");
  if (
    TRANSIENT_WRANGLER_ERROR.test(stdoutText) ||
    TRANSIENT_WRANGLER_ERROR.test(stderrText)
  ) {
    return new Error("wrangler_transient_transport_failure");
  }
  const combined = `${stdoutText}\n${stderrText}`.toLowerCase();
  const category = [
    ["ambiguous column name", "ambiguous_column"],
    ["no such column", "missing_column"],
    ["no such table", "missing_table"],
    ["syntax error", "syntax_error"],
    ["foreign key constraint", "foreign_key_constraint"],
    ["unique constraint", "unique_constraint"],
    ["too many terms", "query_term_limit"],
    ["not authorized", "authorization"],
  ].find(([signal]) => combined.includes(signal))?.[1];
  if (category) return new Error(`${fallback}:${category}`);
  return new Error(fallback);
}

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
  const execute = options.execute ?? execFileAsync;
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
        const { stdout } = await runWranglerOperationWithRetry(
          async () => {
            try {
              return await execute("wrangler", args, {
                cwd: projectRoot,
                maxBuffer: 10 * 1024 * 1024,
              });
            } catch (error) {
              throw createWranglerCommandError(
                error && typeof error === "object" && "stdout" in error
                  ? error.stdout
                  : "",
                error && typeof error === "object" && "stderr" in error
                  ? error.stderr
                  : "",
                "wrangler_d1_execute_failed",
              );
            }
          },
          {
            sleep: options.sleep,
            onRetry: options.onRetry,
          },
        );
        return parseWranglerRows(stdout);
      } catch (error) {
        throw new Error(
          error instanceof Error ? error.message : "wrangler_d1_execute_failed",
          {
            cause: error,
          },
        );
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
