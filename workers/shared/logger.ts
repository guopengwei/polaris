import { redactLogMeta } from "./redaction";

type LogLevel = "debug" | "info" | "warn" | "error";

export type LogMeta = Record<string, unknown>;

export interface WorkerLogger {
  readonly scope: string;
  readonly meta: LogMeta;
  debug(message: string, meta?: LogMeta): void;
  info(message: string, meta?: LogMeta): void;
  warn(message: string, meta?: LogMeta): void;
  error(message: string, meta?: LogMeta): void;
  child(meta: LogMeta): WorkerLogger;
}

const consoleByLevel: Record<LogLevel, (...args: unknown[]) => void> = {
  debug: console.debug.bind(console),
  info: console.info.bind(console),
  warn: console.warn.bind(console),
  error: console.error.bind(console),
};

function serialiseMeta(
  meta: LogMeta | undefined,
): Record<string, unknown> | undefined {
  if (!meta) return undefined;
  try {
    return JSON.parse(JSON.stringify(meta));
  } catch {
    return meta;
  }
}

function emitLog(
  level: LogLevel,
  scope: string,
  base: LogMeta,
  message: string,
  meta?: LogMeta,
) {
  const logger = consoleByLevel[level] ?? console.log.bind(console);
  const mergedMeta = { scope, ...base, ...meta };
  const payload = serialiseMeta(redactLogMeta(mergedMeta));
  if (payload) {
    logger(message, payload);
  } else {
    logger(message);
  }
}

export function createLogger(
  scope: string,
  baseMeta: LogMeta = {},
): WorkerLogger {
  function withBoundMeta(additional: LogMeta): WorkerLogger {
    const nextMeta = { ...baseMeta, ...additional };
    return createLogger(scope, nextMeta);
  }

  return Object.freeze({
    scope,
    meta: { ...baseMeta },
    debug(message: string, meta?: LogMeta) {
      emitLog("debug", scope, baseMeta, message, meta);
    },
    info(message: string, meta?: LogMeta) {
      emitLog("info", scope, baseMeta, message, meta);
    },
    warn(message: string, meta?: LogMeta) {
      emitLog("warn", scope, baseMeta, message, meta);
    },
    error(message: string, meta?: LogMeta) {
      emitLog("error", scope, baseMeta, message, meta);
    },
    child(meta: LogMeta) {
      return withBoundMeta(meta);
    },
  });
}
