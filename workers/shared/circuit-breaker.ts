export type CircuitBreakerState = "closed" | "open" | "half-open";

export interface CircuitBreakerOptions {
  readonly failureThreshold?: number;
  readonly successThreshold?: number;
  readonly cooldownMs?: number;
  readonly maxCooldownMs?: number;
  readonly jitterRatio?: number;
  readonly name?: string;
  readonly clock?: () => number;
  readonly random?: () => number;
}

export class CircuitBreakerOpenError extends Error {
  readonly breakerName: string;
  readonly nextAttemptAt: number;

  constructor(breakerName: string, nextAttemptAt: number, message?: string) {
    super(message ?? `Circuit breaker "${breakerName}" is open`);
    this.name = "CircuitBreakerOpenError";
    this.breakerName = breakerName;
    this.nextAttemptAt = nextAttemptAt;
  }
}

export class CircuitBreaker {
  readonly name: string;
  private readonly failureThreshold: number;
  private readonly successThreshold: number;
  private readonly baseCooldownMs: number;
  private readonly maxCooldownMs: number;
  private readonly jitterRatio: number;
  private readonly clock: () => number;
  private readonly random: () => number;

  private state: CircuitBreakerState = "closed";
  private failureCount = 0;
  private successCount = 0;
  private cooldownMs: number;
  private nextAttemptAt = 0;

  constructor(options: CircuitBreakerOptions = {}) {
    this.name = options.name ?? "default";
    this.failureThreshold = Math.max(1, options.failureThreshold ?? 5);
    this.successThreshold = Math.max(1, options.successThreshold ?? 2);
    this.baseCooldownMs = Math.max(1000, options.cooldownMs ?? 10_000);
    this.maxCooldownMs = Math.max(
      this.baseCooldownMs,
      options.maxCooldownMs ?? 120_000,
    );
    this.jitterRatio = Math.min(Math.max(options.jitterRatio ?? 0.25, 0), 1);
    this.clock = options.clock ?? (() => Date.now());
    this.random = options.random ?? Math.random;
    this.cooldownMs = this.baseCooldownMs;
  }

  getState(): CircuitBreakerState {
    return this.state;
  }

  getFailureCount(): number {
    return this.failureCount;
  }

  getNextAttemptAt(): number {
    return this.nextAttemptAt;
  }

  async execute<T>(operation: () => Promise<T>): Promise<T> {
    const now = this.clock();

    if (this.state === "open") {
      if (now < this.nextAttemptAt) {
        throw new CircuitBreakerOpenError(this.name, this.nextAttemptAt);
      }
      this.state = "half-open";
    }

    try {
      const result = await operation();
      this.recordSuccess();
      return result;
    } catch (error) {
      this.recordFailure();
      throw error;
    }
  }

  recordSuccess() {
    if (this.state === "half-open") {
      this.successCount += 1;
      if (this.successCount >= this.successThreshold) {
        this.close();
      }
      return;
    }

    this.failureCount = 0;
    this.successCount = 0;
  }

  recordFailure() {
    this.failureCount += 1;
    if (this.failureCount < this.failureThreshold) {
      return;
    }

    const now = this.clock();
    this.state = "open";
    this.successCount = 0;
    this.cooldownMs = Math.min(this.cooldownMs * 2, this.maxCooldownMs);
    this.nextAttemptAt = now + this.applyJitter(this.cooldownMs);
  }

  reset() {
    this.state = "closed";
    this.failureCount = 0;
    this.successCount = 0;
    this.cooldownMs = this.baseCooldownMs;
    this.nextAttemptAt = 0;
  }

  private close() {
    this.state = "closed";
    this.failureCount = 0;
    this.successCount = 0;
    this.cooldownMs = this.baseCooldownMs;
    this.nextAttemptAt = 0;
  }

  private applyJitter(duration: number): number {
    if (this.jitterRatio <= 0) {
      return duration;
    }
    const jitter = duration * this.jitterRatio;
    const min = duration - jitter;
    const max = duration + jitter;
    return Math.floor(this.random() * (max - min + 1) + min);
  }
}
