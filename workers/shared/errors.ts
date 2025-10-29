export interface HttpErrorOptions {
  readonly expose?: boolean;
  readonly code?: string;
  readonly details?: Record<string, unknown>;
  readonly cause?: unknown;
}

export class HttpError extends Error {
  readonly status: number;
  readonly expose: boolean;
  readonly code?: string;
  readonly details?: Record<string, unknown>;

  constructor(status: number, message: string, options: HttpErrorOptions = {}) {
    super(message, { cause: options.cause });
    this.name = "HttpError";
    this.status = status;
    this.expose = options.expose ?? status < 500;
    this.code = options.code;
    this.details = options.details;
  }
}

export function isHttpError(error: unknown): error is HttpError {
  return error instanceof HttpError;
}
