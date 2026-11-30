import type { Env } from "@workers/shared/bindings";
import {
  afterAll,
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";
import { createTestContext } from "./utils/test-env";

function blobToString(value: string | ArrayBuffer | null | undefined): string {
  if (typeof value === "string") {
    return value;
  }
  if (value instanceof ArrayBuffer) {
    return new TextDecoder().decode(value);
  }
  return "";
}

describe("error reporting", () => {
  let context: Awaited<ReturnType<typeof createTestContext>>;
  const runtime = globalThis as typeof globalThis & {
    __CLOUDFLARE_ENV__?: Env;
  };

  beforeAll(async () => {
    context = await createTestContext();
    runtime.__CLOUDFLARE_ENV__ = context.env;
  });

  afterAll(() => {
    context?.dispose();
    delete runtime.__CLOUDFLARE_ENV__;
  });

  beforeEach(() => {
    runtime.__CLOUDFLARE_ENV__ = context.env;
    context.metrics.drain();
    vi.spyOn(console, "error").mockImplementation(() => {});
    vi.spyOn(console, "warn").mockImplementation(() => {});
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("records critical errors into centralized metrics", async () => {
    const { reportError } = await import("~/lib/utils/error-reporting.server");

    reportError("support_queue_loader_failed", new Error("PrivateDiagnosis"), {
      operation: "support_queue_loader",
      userId: "user-1",
      email: "patient@example.com",
      traceId: "4bf92f3577b34da6a3ce929d0e0e4736",
      requestId: "MyPrivateRequestId",
    });

    const points = context.metrics.drain();
    expect(points).toHaveLength(1);
    expect(JSON.stringify(points)).not.toMatch(
      /PrivateDiagnosis|MyPrivateRequestId|patient@example/,
    );
    expect(blobToString(points[0]?.blobs?.[0])).toBe(
      "4bf92f3577b34da6a3ce929d0e0e4736",
    );
    expect(points[0]?.indexes).toEqual(["app:error.reported"]);

    const dims = JSON.parse(blobToString(points[0]?.blobs?.[3]) || "{}");
    expect(dims.severity).toBe("critical");
    expect(dims.event).toBe("support_queue_loader_failed");
    expect(dims.operation).toBe("support_queue_loader");

    const values = JSON.parse(blobToString(points[0]?.blobs?.[4]) || "{}");
    expect(values.count).toBe(1);

    expect(blobToString(points[0]?.blobs?.[2])).toContain("Error:");
  });

  it("records warnings into centralized metrics", async () => {
    const { reportWarning } = await import(
      "~/lib/utils/error-reporting.server"
    );

    reportWarning("document_cleanup_failed", {
      operation: "document_cleanup",
      userId: "user-2",
    });

    const points = context.metrics.drain();
    expect(points).toHaveLength(1);
    expect(points[0]?.indexes).toEqual(["app:warning.reported"]);

    const dims = JSON.parse(blobToString(points[0]?.blobs?.[3]) || "{}");
    expect(dims.severity).toBe("warning");
    expect(dims.event).toBe("document_cleanup_failed");
    expect(dims.operation).toBe("document_cleanup");
  });
});
