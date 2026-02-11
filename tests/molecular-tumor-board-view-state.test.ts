import { describe, expect, it } from "vitest";

import {
  resolveMolecularTumorBoardInitialViewMode,
  resolveMolecularTumorBoardSectionParamUpdate,
  resolveMolecularTumorBoardSectionSearchValue,
  resolveMolecularTumorBoardSelectedTaskId,
} from "~/lib/services/molecular-tumor-board-view-state";

describe("molecular tumor board view state", () => {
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
});
