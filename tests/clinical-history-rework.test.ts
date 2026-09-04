import { describe, expect, it, vi } from "vitest";
import {
  createWranglerCommandError,
  createWranglerD1Adapter,
  runWranglerOperationWithRetry,
} from "../scripts/run-all/cli.mjs";
import {
  buildClinicalReworkInventorySql,
  runClinicalHistoryRework,
} from "../scripts/run-all/history-rework-operations.mjs";

const now = new Date("2026-08-28T00:00:00.000Z");

function item(state: string) {
  return {
    id: "rework:v3:guideline_analysis:analysis-1",
    batch_id: "batch-1",
    artifact_type: "guideline_analysis",
    artifact_id: "analysis-1",
    patient_id: "patient-1",
    original_snapshot_id: "snapshot-1",
    original_snapshot_hash: "hash-1",
    original_payment_record_id: "payment-1",
    archive_id: "rework:v3:guideline_analysis:analysis-1",
    archive_r2_key: state === "inventoried" ? null : "archive/key.json",
    archive_checksum: state === "inventoried" ? null : "checksum",
    referenced_r2_keys: '["reports/patient-1/guideline/analysis-1.pdf"]',
    original_parameters: '{"language":"en","guidelineId":"Breast Cancer"}',
    replacement_id: "rework:v3:guideline_analysis:analysis-1:replacement",
    replacement_payment_record_id: null,
    state,
  };
}

describe("clinical history rework", () => {
  it("retries transient Wrangler transport failures", async () => {
    const operation = vi
      .fn()
      .mockRejectedValueOnce(new Error('{"error":{"text":"fetch failed"}}'))
      .mockRejectedValueOnce(new Error("network connection reset"))
      .mockResolvedValue(Buffer.from("archived"));
    const sleep = vi.fn(async () => undefined);

    await expect(
      runWranglerOperationWithRetry(operation, { sleep }),
    ).resolves.toEqual(Buffer.from("archived"));
    expect(operation).toHaveBeenCalledTimes(3);
    expect(sleep).toHaveBeenNthCalledWith(1, 1_000);
    expect(sleep).toHaveBeenNthCalledWith(2, 2_000);
  });

  it("does not retry permanent Wrangler failures", async () => {
    const operation = vi.fn().mockRejectedValue(new Error("invalid api token"));
    const sleep = vi.fn(async () => undefined);

    await expect(
      runWranglerOperationWithRetry(operation, { sleep }),
    ).rejects.toThrow("invalid api token");
    expect(operation).toHaveBeenCalledOnce();
    expect(sleep).not.toHaveBeenCalled();
  });

  it("classifies stdout-only fetch failures without exposing stdout", () => {
    const stdout = Buffer.from(
      '{"error":{"text":"fetch failed"},"content":"patient data"}',
    );

    const error = createWranglerCommandError(stdout, Buffer.alloc(0));

    expect(error.message).toBe("wrangler_transient_transport_failure");
    expect(error.message).not.toContain("patient data");
  });

  it("exposes only allowlisted permanent D1 error categories", () => {
    const error = createWranglerCommandError(
      '{"error":{"text":"no such column: private_name"}}',
      "",
      "wrangler_d1_execute_failed",
    );

    expect(error.message).toBe("wrangler_d1_execute_failed:missing_column");
    expect(error.message).not.toContain("private_name");
  });

  it("retries stdout-only transport failures from the D1 adapter", async () => {
    const execute = vi
      .fn()
      .mockRejectedValueOnce({
        stdout: '{"error":{"text":"fetch failed"},"data":"private"}',
        stderr: "",
      })
      .mockResolvedValue({
        stdout: '[{"results":[{"count":1}]}]',
        stderr: "",
      });
    const sleep = vi.fn(async () => undefined);
    const db = createWranglerD1Adapter({ execute, sleep, remote: true });

    await expect(
      db.query("select count(*) as count from jobs"),
    ).resolves.toEqual([{ count: 1 }]);
    expect(execute).toHaveBeenCalledTimes(2);
    expect(sleep).toHaveBeenCalledWith(1_000);
  });

  it("keeps inventory read-only by default and caps a batch at ten", async () => {
    const query = vi
      .fn()
      .mockResolvedValueOnce([
        {
          artifact_type: "guideline_analysis",
          artifact_id: "analysis-1",
        },
      ])
      .mockResolvedValueOnce([]);
    const report = await runClinicalHistoryRework({
      db: { query },
      phase: "inventory",
      batchId: "batch-1",
      limit: 100,
      write: false,
      now,
    });
    expect(report).toMatchObject({ mode: "dry-run", candidateCount: 1 });
    expect(query).toHaveBeenCalledTimes(2);
    expect((query.mock.calls as unknown as Array<[string]>)[0]?.[0]).toMatch(
      /^with inventory/iu,
    );
    expect(
      buildClinicalReworkInventorySql({ limit: 100, patientId: undefined }),
    ).toContain("limit 10");
  });

  it("verifies the R2 checksum before advancing the archive state", async () => {
    const archived = new Map<string, string>();
    const query = vi
      .fn()
      .mockResolvedValueOnce([{ blocked_count: 0 }])
      .mockResolvedValueOnce([item("inventoried")])
      .mockResolvedValueOnce([])
      .mockResolvedValueOnce([{ id: "analysis-1", analysis: "original" }])
      .mockResolvedValueOnce([])
      .mockResolvedValueOnce([]);
    const report = await runClinicalHistoryRework({
      db: { query },
      archive: {
        put: vi.fn(async (key: string, content: string) =>
          archived.set(key, content),
        ),
        get: vi.fn(async (key: string) => archived.get(key)),
      },
      phase: "archive",
      batchId: "batch-1",
      adminUserId: "admin-1",
      write: true,
      limit: 10,
      now,
    });
    expect(report.processedCount).toBe(1);
    expect(query.mock.calls[4]?.[0]).toMatch(
      /archive_checksum[\s\S]+state = 'archived'/u,
    );
  });

  it("binds regeneration to the original snapshot and free-admin payment", async () => {
    const query = vi
      .fn()
      .mockResolvedValueOnce([{ blocked_count: 0 }])
      .mockResolvedValueOnce([item("archived")])
      .mockResolvedValueOnce([])
      .mockResolvedValueOnce([])
      .mockResolvedValueOnce([])
      .mockResolvedValueOnce([]);
    const regenerate = vi.fn(async () => ({ validated: true }));
    await runClinicalHistoryRework({
      db: { query },
      generator: { regenerate },
      phase: "regenerate",
      batchId: "batch-1",
      adminUserId: "admin-1",
      write: true,
      limit: 10,
      now,
    });
    expect(query.mock.calls[3]?.[0]).toContain("'free_admin', 0");
    expect(regenerate).toHaveBeenCalledWith(
      expect.objectContaining({
        original_snapshot_id: "snapshot-1",
        force: true,
        hidden: true,
      }),
    );
    expect(query.mock.calls[4]?.[0]).toContain("state = 'validated'");
  });
});
