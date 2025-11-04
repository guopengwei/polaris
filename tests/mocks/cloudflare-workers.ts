import { vi } from "vitest";

// Mock cloudflare:workers module for tests
const mockEnv = {
  DB: {
    prepare: vi.fn(),
  },
  APP_KV: {},
  R2: {},
  METRICS: {},
};

// Mock the cloudflare:workers module
vi.mock("cloudflare:workers", () => ({
  env: mockEnv,
}));

const env: Env | undefined = (
  globalThis as typeof globalThis & { __CLOUDFLARE_ENV__?: Env }
).__CLOUDFLARE_ENV__;

if (!env) {
  throw new Error(
    "Test environment not initialised. Call createTestContext() and assign globalThis.__CLOUDFLARE_ENV__ before importing modules that use cloudflare:workers.",
  );
}

export { env };
