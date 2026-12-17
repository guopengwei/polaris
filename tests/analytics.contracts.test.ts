import { executeAnalyticsQuery } from "@workers/analytics/utils";
import { createMetricsDispatcher } from "@workers/shared/metrics";
import { describe, expect, it, vi } from "vitest";

function createMetricCapture() {
  const points: AnalyticsEngineDataPoint[] = [];
  const dataset: AnalyticsEngineDataset = {
    writeDataPoint(point?: AnalyticsEngineDataPoint) {
      if (point) {
        points.push(point);
      }
    },
  };

  return { dataset, points };
}

function blobToString(value: string | ArrayBuffer | null | undefined): string {
  if (typeof value === "string") {
    return value;
  }
  if (value instanceof ArrayBuffer) {
    return new TextDecoder().decode(value);
  }
  return "";
}

describe("analytics contracts", () => {
  it("sends raw SQL and parses rows from data", async () => {
    const fetchMock = vi.fn(async (_input: RequestInfo, init?: RequestInit) => {
      expect(init?.method).toBe("POST");
      expect(init?.body).toBe("SELECT 1 AS value");

      const headers = init?.headers as Record<string, string>;
      expect(headers["content-type"]).toContain("text/plain");
      expect(headers.accept).toBe("application/json");
      expect(headers.authorization).toBe("Bearer token");

      return new Response(JSON.stringify({ data: [{ value: 1 }] }), {
        status: 200,
        headers: { "content-type": "application/json" },
      });
    });

    const rows = await executeAnalyticsQuery<{ value: number }>(
      {
        ANALYTICS_ACCOUNT_ID: "acct_1",
        ANALYTICS_API_TOKEN: "token",
      } as unknown as Env,
      "SELECT 1 AS value",
      fetchMock,
    );

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(rows).toEqual([{ value: 1 }]);
  });

  it("throws when response JSON does not include data array", async () => {
    const fetchMock = vi.fn(async () => {
      return new Response(JSON.stringify({ result: [{ value: 1 }] }), {
        status: 200,
        headers: { "content-type": "application/json" },
      });
    });

    await expect(
      executeAnalyticsQuery<{ value: number }>(
        {
          ANALYTICS_ACCOUNT_ID: "acct_1",
          ANALYTICS_API_TOKEN: "token",
        } as unknown as Env,
        "SELECT 1 AS value",
        fetchMock,
      ),
    ).rejects.toThrow(/data array/i);
  });

  it("retries transient non-JSON analytics responses", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        new Response("<!DOCTYPE html><html><body>temporary edge error</body>", {
          status: 200,
          headers: { "content-type": "text/html" },
        }),
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ data: [{ value: 1 }] }), {
          status: 200,
          headers: { "content-type": "application/json" },
        }),
      );

    const rows = await executeAnalyticsQuery<{ value: number }>(
      {
        ANALYTICS_ACCOUNT_ID: "acct_1",
        ANALYTICS_API_TOKEN: "token",
      } as unknown as Env,
      "SELECT 1 AS value",
      fetchMock,
    );

    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(rows).toEqual([{ value: 1 }]);
  });

  it("writes metrics with exactly one index", () => {
    const { dataset, points } = createMetricCapture();
    const metrics = createMetricsDispatcher({
      dataset,
      scope: "api",
    });

    metrics.record("http.request", {
      dims: { method: "GET", status: 200 },
      values: { durationMs: 120 },
      traceId: "trace_1",
      requestId: "req_1",
    });

    expect(points).toHaveLength(1);
    expect(points[0]?.indexes).toEqual(["api:http.request"]);
  });

  it("normalizes dynamic HTTP route segments before writing", () => {
    const { dataset, points } = createMetricCapture();
    const metrics = createMetricsDispatcher({
      dataset,
      scope: "api",
    });

    metrics.httpRequest({
      method: "GET",
      path: "/api/patients/nt2AZZSr3ci6OWUpEG38f7GZwUBJ01CZ/encounters/550e8400-e29b-41d4-a716-446655440000/events/123456789",
      status: 200,
      durationMs: 42,
    });

    expect(points).toHaveLength(1);
    expect(points[0]?.blobs?.[6]).toBe(
      "/api/patients/:id/encounters/:id/events/:id",
    );
    expect(points[0]?.doubles).toEqual([42, 200]);

    const dims = JSON.parse(blobToString(points[0]?.blobs?.[3]) || "{}");
    expect(dims.path).toBe("/api/patients/:id/encounters/:id/events/:id");
  });

  it.each([
    ["/upload/managed-patient/private", "/upload/managed-patient/:token"],
    [
      "/api/managed-patient-upload-links/private/documents",
      "/api/managed-patient-upload-links/:token/documents",
    ],
    [
      "/dashboard/support/patients/private/reports/type/private",
      "/dashboard/support/patients/:id/*",
    ],
    [
      "/dashboard/managed-patients/private",
      "/dashboard/managed-patients/:id/*",
    ],
    ["/unknown-private/extra", "/unknown"],
  ])(
    "emits templates only for %s through both HTTP metric entry points",
    (path, label) => {
      const { dataset, points } = createMetricCapture();
      const metrics = createMetricsDispatcher({ dataset, scope: "app" });
      metrics.httpRequest({ method: "GET", path, status: 200, durationMs: 1 });
      metrics.record("http.request", {
        dims: { path, method: "private", url: path, status: 200 },
      });
      expect(points).toHaveLength(2);
      for (const point of points) {
        expect(point.blobs?.[6]).toBe(label);
        expect(JSON.stringify(point)).not.toContain("private");
      }
    },
  );

  it("permits only enumerated Deep Search failure codes, never provider text", () => {
    const { dataset, points } = createMetricCapture();
    const metrics = createMetricsDispatcher({ dataset, scope: "deep-search" });
    const privateText = "synthetic patient note unusual variation";
    for (const error of [privateText, "provider_request_failed"]) {
      metrics.queueJob({
        queue: "DEEP_SEARCH_QUEUE",
        jobType: "deep-search",
        status: "failed",
        durationMs: 24,
        attempts: 1,
        error,
        traceId: privateText,
        requestId: privateText,
      });
    }
    expect(points.map((point) => blobToString(point.blobs?.[2]))).toEqual([
      "search_failed",
      "provider_request_failed",
    ]);
    expect(JSON.stringify(points)).not.toContain(privateText);
  });

  it("redacts sensitive values from error blobs", () => {
    const { dataset, points } = createMetricCapture();
    const metrics = createMetricsDispatcher({
      dataset,
      scope: "notifications",
    });

    const secretToken = "nt2AZZSr3ci6OWUpEG38f7GZwUBJ01CZ";
    metrics.queueJob({
      queue: "NOTIFICATION_QUEUE",
      jobType: "reminder_delivery",
      status: "failed",
      durationMs: 321,
      attempts: 4,
      error:
        `failed for ${secretToken} user@example.com ` +
        "550e8400-e29b-41d4-a716-446655440000 1234567890123",
    });

    expect(points).toHaveLength(1);
    const errorBlob = blobToString(points[0]?.blobs?.[2]);
    expect(errorBlob).toContain("[redacted-email]");
    expect(errorBlob).toContain("[redacted-id]");
    expect(errorBlob).toContain("[redacted-token]");
    expect(errorBlob).toContain("[redacted-number]");
    expect(errorBlob).not.toContain(secretToken);
    expect(errorBlob).not.toContain("user@example.com");
  });

  it("keeps structured columns stable for core metric families", () => {
    const { dataset, points } = createMetricCapture();
    const metrics = createMetricsDispatcher({
      dataset,
      scope: "app",
    });

    metrics.record("gemini.call", {
      dims: {
        feature: "assistant.chat",
        model: "gemini-4-hydrogen",
        status: "succeeded",
      },
      values: {
        requestTokens: 640,
        responseTokens: 320,
      },
    });

    metrics.queueJob({
      queue: "AI_QUEUE",
      jobType: "molecular-tumor-board",
      status: "processing",
      durationMs: 275,
      attempts: 2,
    });

    metrics.record("analytics.synthetic_smoke", {
      dims: {
        status: "probe",
        worker: "analytics-cost",
        environment: "staging",
      },
      values: {
        count: 1,
      },
    });

    expect(points).toHaveLength(3);

    expect(points[0]?.indexes).toEqual(["app:gemini.call"]);
    expect(points[0]?.doubles).toEqual([640, 320]);
    expect(points[0]?.blobs?.[5]).toBe("succeeded");
    expect(points[0]?.blobs?.[6]).toBe("assistant.chat");
    expect(points[0]?.blobs?.[7]).toBe("gemini-4-hydrogen");

    expect(points[1]?.indexes).toEqual(["app:queue.job"]);
    expect(points[1]?.doubles).toEqual([275, 2]);
    expect(points[1]?.blobs?.[5]).toBe("processing");
    expect(points[1]?.blobs?.[6]).toBe("AI_QUEUE");
    expect(points[1]?.blobs?.[7]).toBe("molecular-tumor-board");

    expect(points[2]?.indexes).toEqual(["app:analytics.synthetic_smoke"]);
    expect(points[2]?.doubles).toEqual([1]);
    expect(points[2]?.blobs?.[5]).toBe("probe");
    expect(points[2]?.blobs?.[6]).toBe("analytics-cost");
    expect(points[2]?.blobs?.[7]).toBe("staging");
  });

  it("keeps structured columns stable for extended metric families", () => {
    const { dataset, points } = createMetricCapture();
    const appMetrics = createMetricsDispatcher({
      dataset,
      scope: "app",
    });
    const notificationMetrics = createMetricsDispatcher({
      dataset,
      scope: "notifications",
    });
    const paymentMetrics = createMetricsDispatcher({
      dataset,
      scope: "payments",
    });
    const analyticsMetrics = createMetricsDispatcher({
      dataset,
      scope: "analytics",
    });

    appMetrics.record("language.ai.resolution", {
      dims: {
        feature: "assistant.chat",
        effectiveSource: "ui_override",
        effectiveLanguage: "fr",
        hasStoredPreference: true,
      },
    });

    appMetrics.record("report.quality", {
      dims: {
        worker: "molecular-tumor-board",
        stage: "selected",
        valid: "yes",
        retryUsed: "yes",
      },
      values: {
        wordCount: 1200,
        inlineCitationCount: 8,
        referenceCount: 6,
        sectionCoverage: 11,
        requiredSections: 12,
        missingSections: 1,
        underDepthSections: 2,
      },
    });

    notificationMetrics.record("notifications.reminder_scheduling", {
      dims: {
        status: "completed",
      },
      values: {
        processedSchedules: 7,
        queuedDeliveries: 18,
        disabledSchedules: 1,
      },
    });

    paymentMetrics.record("payments.batch_created", {
      dims: {
        processor: "tango",
        source: "automation",
      },
      values: {
        itemCount: 9,
      },
    });

    analyticsMetrics.record("analytics.queue_reliability_window", {
      dims: {
        windowHours: 6,
        threshold: 0.1,
        minEvents: 20,
      },
      values: {
        totalCount: 200,
        failureCount: 34,
        successCount: 166,
        failureRate: 0.17,
        avgAttempts: 1.58,
        maxAttemptsSeen: 6,
      },
    });

    analyticsMetrics.record("db.query", {
      dims: {
        operation: "all",
        status: "succeeded",
      },
      values: {
        count: 3,
        durationMs: 18,
      },
    });

    analyticsMetrics.record("r2.operation", {
      dims: {
        operation: "get",
        status: "failed",
      },
      values: {
        count: 1,
        durationMs: 7,
      },
      error: "bucket timeout",
    });

    expect(points).toHaveLength(7);

    expect(points[0]?.indexes).toEqual(["app:language.ai.resolution"]);
    expect(points[0]?.doubles).toEqual([1]);
    expect(points[0]?.blobs?.[5]).toBe("ui_override");
    expect(points[0]?.blobs?.[6]).toBe("assistant.chat");
    expect(points[0]?.blobs?.[7]).toBe("fr");

    expect(points[1]?.indexes).toEqual(["app:report.quality"]);
    expect(points[1]?.doubles).toEqual([1200, 8, 6, 11, 12, 1, 2, 1]);
    expect(points[1]?.blobs?.[5]).toBe("selected");
    expect(points[1]?.blobs?.[6]).toBe("molecular-tumor-board");
    expect(points[1]?.blobs?.[7]).toBe("yes");

    expect(points[2]?.indexes).toEqual([
      "notifications:notifications.reminder_scheduling",
    ]);
    expect(points[2]?.doubles).toEqual([7, 18, 1]);
    expect(points[2]?.blobs?.[5]).toBe("completed");
    expect(points[2]?.blobs?.[6]).toBe("reminder_scheduling");
    expect(points[2]?.blobs?.[7]).toBe("");

    expect(points[3]?.indexes).toEqual(["payments:payments.batch_created"]);
    expect(points[3]?.doubles).toEqual([9]);
    expect(points[3]?.blobs?.[5]).toBe("created");
    expect(points[3]?.blobs?.[6]).toBe("tango");
    expect(points[3]?.blobs?.[7]).toBe("automation");

    expect(points[4]?.indexes).toEqual([
      "analytics:analytics.queue_reliability_window",
    ]);
    expect(points[4]?.doubles).toEqual([200, 34, 166, 0.17, 1.58, 6]);
    expect(points[4]?.blobs?.[5]).toBe("");
    expect(points[4]?.blobs?.[6]).toBe("6");
    expect(points[4]?.blobs?.[7]).toBe("0.1");

    expect(points[5]?.indexes).toEqual(["analytics:db.query"]);
    expect(points[5]?.doubles).toEqual([3, 18]);
    expect(points[5]?.blobs?.[5]).toBe("succeeded");
    expect(points[5]?.blobs?.[6]).toBe("all");
    expect(points[5]?.blobs?.[7]).toBe("");

    expect(points[6]?.indexes).toEqual(["analytics:r2.operation"]);
    expect(points[6]?.doubles).toEqual([1, 7]);
    expect(points[6]?.blobs?.[5]).toBe("failed");
    expect(points[6]?.blobs?.[6]).toBe("get");
    expect(points[6]?.blobs?.[7]).toBe("");
    expect(points[6]?.blobs?.[2]).toBe("bucket timeout");
  });

  it("stores doc extraction status in structured blobs", () => {
    const { dataset, points } = createMetricCapture();
    const metrics = createMetricsDispatcher({
      dataset,
      scope: "doc",
    });

    metrics.record("doc.gemini_extraction", {
      dims: {
        status: "manual_review",
        strategy: "gemini_pdf",
        extractionMethod: "gemini_structured",
      },
      values: {
        latencyMs: 1250,
        sizeBytes: 4096,
      },
      traceId: "trace_1",
      requestId: "job_1",
      error: "structured extraction returned empty entities",
    });

    expect(points).toHaveLength(1);
    expect(points[0]?.indexes).toEqual(["doc:doc.gemini_extraction"]);
    expect(points[0]?.doubles).toEqual([1250, 4096]);
    expect(points[0]?.blobs?.[5]).toBe("manual_review");
    expect(points[0]?.blobs?.[6]).toBe("gemini_pdf");
    expect(points[0]?.blobs?.[7]).toBe("gemini_structured");

    const dims = JSON.parse(blobToString(points[0]?.blobs?.[3]) || "{}");
    expect(dims.status).toBe("manual_review");
  });

  it("keeps structured columns stable for canonical llm job metrics", () => {
    const { dataset, points } = createMetricCapture();
    const metrics = createMetricsDispatcher({
      dataset,
      scope: "ai",
    });

    metrics.record("llm_job.created", {
      dims: {
        worker: "ai",
        jobType: "document_summary",
        phase: "default",
        status: "queued",
      },
      values: {
        count: 1,
        attempt: 0,
        sweepAttempts: 0,
      },
      traceId: "trace-created",
      requestId: "req-created",
    });

    metrics.record("llm_job.swept", {
      dims: {
        worker: "ai",
        jobType: "*",
        phase: "*",
        status: "completed",
      },
      values: {
        count: 1,
        scanned: 3,
        requeued: 2,
        markedFailed: 1,
      },
      traceId: "trace-swept",
      requestId: "req-swept",
    });

    metrics.record("llm_job.legacy_mirror_failed", {
      dims: {
        worker: "ai",
        jobType: "document_summary",
        phase: "default",
        status: "queued",
        hook: "onCreated",
      },
      values: {
        count: 1,
      },
      error: "mirror unavailable",
    });

    expect(points).toHaveLength(3);

    expect(points[0]?.indexes).toEqual(["ai:llm_job.created"]);
    expect(points[0]?.doubles).toEqual([1, 0, 0, 0, 0, 0]);
    expect(points[0]?.blobs?.[5]).toBe("queued");
    expect(points[0]?.blobs?.[6]).toBe("ai");
    expect(points[0]?.blobs?.[7]).toBe("document_summary:default");

    expect(points[1]?.indexes).toEqual(["ai:llm_job.swept"]);
    expect(points[1]?.doubles).toEqual([1, 0, 0, 3, 2, 1]);
    expect(points[1]?.blobs?.[5]).toBe("completed");
    expect(points[1]?.blobs?.[6]).toBe("ai");
    expect(points[1]?.blobs?.[7]).toBe("*:*");

    expect(points[2]?.indexes).toEqual(["ai:llm_job.legacy_mirror_failed"]);
    expect(points[2]?.doubles).toEqual([1, 0, 0, 0, 0, 0]);
    expect(points[2]?.blobs?.[5]).toBe("queued");
    expect(points[2]?.blobs?.[6]).toBe("ai");
    expect(points[2]?.blobs?.[7]).toBe("document_summary:default:onCreated");
    expect(points[2]?.blobs?.[2]).toBe("mirror unavailable");
  });
});
