import { describe, expect, it } from "vitest";
import {
  getRunAllCanaryBucket,
  resolveRunAllOrchestrationVersion,
} from "~/lib/services/run-all-canary";

describe("run-all v2 canary", () => {
  it("assigns a patient to one stable bucket", () => {
    const first = getRunAllCanaryBucket("patient-stable-123");
    expect(first).toBeGreaterThanOrEqual(0);
    expect(first).toBeLessThan(100);
    expect(getRunAllCanaryBucket("patient-stable-123")).toBe(first);
  });

  it("honors percentage boundaries", () => {
    expect(
      resolveRunAllOrchestrationVersion({
        patientId: "patient-boundary",
        enabled: "true",
        percent: "0",
      }),
    ).toBe(1);
    expect(
      resolveRunAllOrchestrationVersion({
        patientId: "patient-boundary",
        enabled: "true",
        percent: "100",
      }),
    ).toBe(2);
  });

  it("gives the kill switch precedence", () => {
    expect(
      resolveRunAllOrchestrationVersion({
        patientId: "patient-killed",
        enabled: "false",
        percent: "100",
      }),
    ).toBe(1);
  });

  it("rejects invalid percentages when the canary is enabled", () => {
    for (const percent of ["-1", "101", "1.5", "not-a-number"]) {
      expect(() =>
        resolveRunAllOrchestrationVersion({
          patientId: "patient-invalid",
          enabled: "true",
          percent,
        }),
      ).toThrow("run_all_orchestration_v2_percent_invalid");
    }
  });
});
