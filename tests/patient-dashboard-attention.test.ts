import { describe, expect, it } from "vitest";
import { resolveDashboardAttention } from "~/lib/patient-dashboard/attention";

describe("patient dashboard attention priority", () => {
  it("surfaces a flagged biomarker before routine tasks and documents", () => {
    expect(
      resolveDashboardAttention({
        flaggedBiomarkers: 1,
        pendingTodos: 3,
        pendingDocuments: 2,
      }),
    ).toBe("flagged_biomarker");
  });

  it("falls through tasks, documents, then the all-clear state", () => {
    expect(
      resolveDashboardAttention({
        flaggedBiomarkers: 0,
        pendingTodos: 1,
        pendingDocuments: 1,
      }),
    ).toBe("task");
    expect(
      resolveDashboardAttention({
        flaggedBiomarkers: 0,
        pendingTodos: 0,
        pendingDocuments: 1,
      }),
    ).toBe("document");
    expect(
      resolveDashboardAttention({
        flaggedBiomarkers: 0,
        pendingTodos: 0,
        pendingDocuments: 0,
      }),
    ).toBe("all_clear");
  });
});

it("prioritizes patient review actions and does not clear a conflicting task", () => {
  const clear = { flaggedBiomarkers: 0, pendingTodos: 0, pendingDocuments: 0 };
  expect(resolveDashboardAttention({ ...clear, openPatientActions: 1 })).toBe(
    "patient_action",
  );
  expect(resolveDashboardAttention({ ...clear, conflictingTodos: 1 })).toBe(
    "task_conflict",
  );
});
