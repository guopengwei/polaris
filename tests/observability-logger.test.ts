import { afterEach, expect, it, vi } from "vitest";
import { createLogger } from "~/lib/observability/logger";

afterEach(() => vi.restoreAllMocks());
it("preserves severity, child metadata, event and a safe error descriptor", () => {
  const spy = vi.spyOn(console, "error").mockImplementation(() => {});
  const base = createLogger("billing", {
    requestId: "7f4a8d9c0b1e2f3a-SJC",
    revision: 1,
  });
  const child = base.child({ revision: 2 });
  child.critical(
    "checkout.failed",
    { attempt: 3, token: "secret" },
    new Error("private clinical text"),
  );
  expect(spy).toHaveBeenCalledWith(
    "checkout.failed",
    expect.objectContaining({
      level: "critical",
      scope: "billing",
      revision: 2,
      attempt: 3,
      requestId: "7f4a8d9c0b1e2f3a-SJC",
      timestamp: expect.any(String),
      error: { name: "Error", message: "[REDACTED]" },
    }),
  );
  expect(JSON.stringify(spy.mock.calls)).not.toMatch(
    /secret|private clinical text/u,
  );
  expect(base.meta.revision).toBe(1);
});
