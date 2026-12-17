import { describe, expect, it } from "vitest";
import { runCurrentCaseReprocessingCli } from "../scripts/run-all/reprocess-current-cases.mjs";

describe("explicit maintenance scope", () => {
  const args = ["--remote", "--write", "--batch-id=synthetic-review"];
  it("requires a known explicit scope before installing a token", async () => {
    await expect(runCurrentCaseReprocessingCli(args)).rejects.toThrow(
      "case_reprocessing_scope_required",
    );
  });
  it("requires an explicit finite page budget for writes", async () => {
    await expect(
      runCurrentCaseReprocessingCli([...args, "--scope=all-current"]),
    ).rejects.toThrow("case_reprocessing_max_batches_required_1_to_100");
  });
});
