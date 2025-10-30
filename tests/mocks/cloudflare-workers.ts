const env: Env | undefined = (
  globalThis as typeof globalThis & { __CLOUDFLARE_ENV__?: Env }
).__CLOUDFLARE_ENV__;

if (!env) {
  throw new Error(
    "Test environment not initialised. Call createTestContext() and assign globalThis.__CLOUDFLARE_ENV__ before importing modules that use cloudflare:workers.",
  );
}

export { env };
