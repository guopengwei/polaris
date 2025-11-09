import { vi } from "vitest";

// Mock cloudflare:workers module for tests
// Use a getter to lazily resolve the environment
const mockEnvGetter = {
  get env() {
    const env: Env | undefined = (
      globalThis as typeof globalThis & { __CLOUDFLARE_ENV__?: Env }
    ).__CLOUDFLARE_ENV__;

    if (!env) {
      throw new Error(
        "Test environment not initialised. Call createTestContext() and assign globalThis.__CLOUDFLARE_ENV__ before importing modules that use cloudflare:workers.",
      );
    }

    return env;
  },
};

// Mock the cloudflare:workers module
vi.mock("cloudflare:workers", () => mockEnvGetter);

// Export a function to get env lazily
export function getEnv(): Env {
  return mockEnvGetter.env;
}

// For backward compatibility, also export as a getter
export { mockEnvGetter as env };
