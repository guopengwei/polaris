import { describe, expect, it } from "vitest";

import {
  countDistinctMolecularTumorBoardSourceDocuments,
  isMolecularTumorBoardRefreshCompleted,
  resolveMolecularTumorBoardInitialViewMode,
  resolveMolecularTumorBoardReportUrlUpdate,
  resolveMolecularTumorBoardSectionParamUpdate,
  resolveMolecularTumorBoardSectionSearchValue,
  resolveMolecularTumorBoardSelectedTaskId,
} from "~/lib/services/molecular-tumor-board-view-state";

describe("molecular tumor board view state", () => {
  it("counts a combined pathology and genomics report once", () => {
    expect(
      countDistinctMolecularTumorBoardSourceDocuments([
        "combined-report",
        "combined-report",
      ]),
    ).toBe(1);
    expect(
      countDistinctMolecularTumorBoardSourceDocuments([
        "pathology-report",
        "genomics-report",
      ]),
    ).toBe(2);
  });

  it("prefers a valid run deep-link for task selection", () => {
    const selectedTaskId = resolveMolecularTumorBoardSelectedTaskId({
      tasks: [{ taskId: "run-a" }, { taskId: "run-b" }],
      runParam: "run-b",
      currentSelectedTaskId: "run-a",
    });

    expect(selectedTaskId).toBe("run-b");
  });

  it("falls back from invalid run deep-link to current selection, then first run", () => {
    const fromCurrent = resolveMolecularTumorBoardSelectedTaskId({
      tasks: [{ taskId: "run-a" }, { taskId: "run-b" }],
      runParam: "missing",
      currentSelectedTaskId: "run-b",
    });

    const fromFirst = resolveMolecularTumorBoardSelectedTaskId({
      tasks: [{ taskId: "run-a" }, { taskId: "run-b" }],
      runParam: "missing",
      currentSelectedTaskId: "stale",
    });

    const fromEmpty = resolveMolecularTumorBoardSelectedTaskId({
      tasks: [],
      runParam: "missing",
      currentSelectedTaskId: "stale",
    });

    expect(fromCurrent).toBe("run-b");
    expect(fromFirst).toBe("run-a");
    expect(fromEmpty).toBeNull();
  });

  it("opens clinical mode when section deep-link is valid", () => {
    const mode = resolveMolecularTumorBoardInitialViewMode({
      sectionParam: "references",
      reportTabs: [{ value: "patient-bottom-line" }, { value: "references" }],
    });

    expect(mode).toBe("clinical");
  });

  it("honors an explicit report view before falling back to section inference", () => {
    expect(
      resolveMolecularTumorBoardInitialViewMode({
        viewParam: "clinical",
        sectionParam: null,
        reportTabs: [{ value: "patient-bottom-line" }],
      }),
    ).toBe("clinical");
    expect(
      resolveMolecularTumorBoardInitialViewMode({
        viewParam: "simple",
        sectionParam: "patient-bottom-line",
        reportTabs: [{ value: "patient-bottom-line" }],
      }),
    ).toBe("simple");
  });

  it("stays in patient mode when section deep-link is missing or invalid", () => {
    const withoutSection = resolveMolecularTumorBoardInitialViewMode({
      sectionParam: null,
      reportTabs: [{ value: "patient-bottom-line" }],
    });

    const invalidSection = resolveMolecularTumorBoardInitialViewMode({
      sectionParam: "not-real",
      reportTabs: [{ value: "patient-bottom-line" }],
    });

    expect(withoutSection).toBe("simple");
    expect(invalidSection).toBe("simple");
  });

  it("resolves section search value from active tab with fallback", () => {
    const activeSection = resolveMolecularTumorBoardSectionSearchValue({
      reportTabs: [{ value: "patient-bottom-line" }, { value: "references" }],
      activeTab: "references",
    });

    const fallbackSection = resolveMolecularTumorBoardSectionSearchValue({
      reportTabs: [{ value: "patient-bottom-line" }, { value: "references" }],
      activeTab: "not-real",
    });

    const noSection = resolveMolecularTumorBoardSectionSearchValue({
      reportTabs: [],
      activeTab: "references",
    });

    expect(activeSection).toBe("references");
    expect(fallbackSection).toBe("patient-bottom-line");
    expect(noSection).toBeNull();
  });

  it("avoids syncing section param while in simple view", () => {
    const nextSection = resolveMolecularTumorBoardSectionParamUpdate({
      viewMode: "simple",
      previousViewMode: null,
      reportTabs: [{ value: "patient-bottom-line" }, { value: "references" }],
      activeTab: "references",
      hasSelectedTask: true,
    });

    expect(nextSection).toBeUndefined();
  });

  it("clears section param when switching back to simple view", () => {
    const nextSection = resolveMolecularTumorBoardSectionParamUpdate({
      viewMode: "simple",
      previousViewMode: "clinical",
      reportTabs: [{ value: "patient-bottom-line" }, { value: "references" }],
      activeTab: "references",
      hasSelectedTask: true,
    });

    expect(nextSection).toBeNull();
  });

  it("syncs section param while in clinical view", () => {
    const nextSection = resolveMolecularTumorBoardSectionParamUpdate({
      viewMode: "clinical",
      previousViewMode: "simple",
      reportTabs: [{ value: "patient-bottom-line" }, { value: "references" }],
      activeTab: "references",
      hasSelectedTask: true,
    });

    expect(nextSection).toBe("references");
  });

  it("keeps the top-level mode and its submenu in one canonical URL state", () => {
    expect(
      resolveMolecularTumorBoardReportUrlUpdate({
        viewMode: "clinical",
        previousViewMode: "simple",
        reportTabs: [{ value: "patient-bottom-line" }, { value: "references" }],
        activeTab: "references",
        hasSelectedTask: true,
        currentView: "simple",
        currentSection: "overview",
      }),
    ).toEqual({ view: "clinical", section: "references" });

    expect(
      resolveMolecularTumorBoardReportUrlUpdate({
        viewMode: "simple",
        previousViewMode: "clinical",
        reportTabs: [{ value: "patient-bottom-line" }],
        activeTab: "patient-bottom-line",
        hasSelectedTask: true,
        currentView: "clinical",
        currentSection: "patient-bottom-line",
      }),
    ).toEqual({ view: "simple", section: null });
  });
});

it("reloads the structured result and manifest only after a completed refresh", () => {
  expect(
    isMolecularTumorBoardRefreshCompleted({
      success: true,
      refreshed: true,
      status: "completed",
    }),
  ).toBe(true);
  for (const response of [
    null,
    {},
    { success: true, refreshed: true, status: "processing" },
    { success: true, refreshed: true, status: "queued" },
    { success: false, status: "completed" },
    { success: true, status: "completed" },
  ])
    expect(isMolecularTumorBoardRefreshCompleted(response)).toBe(false);
});
