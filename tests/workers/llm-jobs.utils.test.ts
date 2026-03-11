import {
  queryInBatches,
  safeParseObject,
} from "@workers/shared/llm-jobs/utils";
import { describe, expect, it, vi } from "vitest";

describe("shared llm-jobs utils", () => {
  it("parses JSON objects and rejects non-object payloads", () => {
    expect(safeParseObject('{"worker":"ai","attempt":1}')).toEqual({
      worker: "ai",
      attempt: 1,
    });
    expect(safeParseObject(null)).toBeNull();
    expect(safeParseObject(undefined)).toBeNull();
    expect(safeParseObject("[]")).toBeNull();
    expect(safeParseObject('"string"')).toBeNull();
    expect(safeParseObject("{")).toBeNull();
  });

  it("queries large id lists in stable batches and flattens the results", async () => {
    const ids = Array.from({ length: 1_201 }, (_, index) => `job-${index}`);
    const queryFn = vi.fn(async (batch: string[]) =>
      batch.map((id) => ({ id, batchSize: batch.length })),
    );

    const rows = await queryInBatches(ids, queryFn, 500);

    expect(queryFn).toHaveBeenCalledTimes(3);
    expect(queryFn.mock.calls[0]?.[0]).toHaveLength(500);
    expect(queryFn.mock.calls[1]?.[0]).toHaveLength(500);
    expect(queryFn.mock.calls[2]?.[0]).toHaveLength(201);
    expect(rows).toHaveLength(1_201);
    expect(rows[0]).toEqual({ id: "job-0", batchSize: 500 });
    expect(rows.at(-1)).toEqual({ id: "job-1200", batchSize: 201 });
  });

  it("rejects non-positive batch sizes", async () => {
    await expect(
      queryInBatches(["job-1"], async () => [{ id: "job-1" }], 0),
    ).rejects.toThrow("batchSize");
  });
});
