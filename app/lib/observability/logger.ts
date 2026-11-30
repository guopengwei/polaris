import {
  redactForLogging,
  redactLogText,
  safeErrorDescriptor,
} from "./redaction";

type Level = "debug" | "info" | "warn" | "error" | "critical";
export type LogMeta = Record<string, unknown>;
export interface Logger {
  readonly scope: string;
  readonly meta: LogMeta;
  debug(message: string, meta?: LogMeta): void;
  info(message: string, meta?: LogMeta): void;
  warn(message: string, meta?: LogMeta): void;
  error(message: string, meta?: LogMeta, cause?: unknown): void;
  critical(message: string, meta?: LogMeta, cause?: unknown): void;
  child(meta: LogMeta): Logger;
}

export function createLogger(scope: string, base: LogMeta = {}): Logger {
  function emit(
    level: Level,
    message: string,
    meta?: LogMeta,
    cause?: unknown,
  ) {
    const safeMessage = redactLogText(message);
    console[level === "critical" ? "error" : level](safeMessage, {
      ...redactForLogging(base),
      ...(meta && redactForLogging(meta)),
      ...(cause !== undefined && { error: safeErrorDescriptor(cause) }),
      level,
      scope: redactLogText(scope),
      timestamp: new Date().toISOString(),
    });
  }
  return Object.freeze({
    scope,
    meta: { ...base },
    debug: (message: string, meta?: LogMeta) => emit("debug", message, meta),
    info: (message: string, meta?: LogMeta) => emit("info", message, meta),
    warn: (message: string, meta?: LogMeta) => emit("warn", message, meta),
    error: (message: string, meta?: LogMeta, cause?: unknown) =>
      emit("error", message, meta, cause),
    critical: (message: string, meta?: LogMeta, cause?: unknown) =>
      emit("critical", message, meta, cause),
    child: (extra: LogMeta) => createLogger(scope, { ...base, ...extra }),
  });
}
