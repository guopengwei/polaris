export interface AiErrorOptions {
  readonly status?: number;
  readonly retryable?: boolean;
  readonly code?: string;
  readonly cause?: unknown;
}

export class AiResponseError extends Error {
  readonly status: number | undefined;
  readonly retryable: boolean;
  readonly code: string | undefined;

  constructor(message: string, options: AiErrorOptions = {}) {
    super(message, { cause: options.cause });
    this.name = "AiResponseError";
    this.status = options.status;
    this.retryable = options.retryable ?? false;
    this.code = options.code;
  }
}

export class AiTransportError extends Error {
  readonly retryable: boolean;

  constructor(
    message: string,
    options: { retryable?: boolean; cause?: unknown } = {},
  ) {
    super(message, { cause: options.cause });
    this.name = "AiTransportError";
    this.retryable = options.retryable ?? true;
  }
}

export function isRetryableError(error: unknown): boolean {
  if (error instanceof AiResponseError) {
    return error.retryable;
  }
  if (error instanceof AiTransportError) {
    return error.retryable;
  }
  return false;
}
