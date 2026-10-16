export type MolecularTumorBoardTaskSelectionItem = {
  taskId: string;
};

export type MolecularTumorBoardSectionItem = {
  value: string;
};

export type MolecularTumorBoardViewMode = "simple" | "clinical";

export function countDistinctMolecularTumorBoardSourceDocuments(
  documentIds: Array<string | null | undefined>,
): number {
  return new Set(documentIds.filter((documentId) => Boolean(documentId))).size;
}

export function resolveMolecularTumorBoardSelectedTaskId(input: {
  tasks: MolecularTumorBoardTaskSelectionItem[];
  runParam: string | null;
  currentSelectedTaskId: string | null;
}): string | null {
  if (input.tasks.length === 0) return null;

  if (
    input.runParam &&
    input.tasks.some((task) => task.taskId === input.runParam)
  ) {
    return input.runParam;
  }

  if (
    input.currentSelectedTaskId &&
    input.tasks.some((task) => task.taskId === input.currentSelectedTaskId)
  ) {
    return input.currentSelectedTaskId;
  }

  return input.tasks[0]?.taskId ?? null;
}

export function resolveMolecularTumorBoardInitialViewMode(input: {
  viewParam?: string | null;
  sectionParam: string | null;
  reportTabs: MolecularTumorBoardSectionItem[];
}): MolecularTumorBoardViewMode {
  if (input.viewParam === "simple" || input.viewParam === "clinical") {
    return input.viewParam;
  }

  if (!input.sectionParam) return "simple";

  const hasRequestedSection = input.reportTabs.some(
    (tab) => tab.value === input.sectionParam,
  );

  return hasRequestedSection ? "clinical" : "simple";
}

export function resolveMolecularTumorBoardSectionSearchValue(input: {
  reportTabs: MolecularTumorBoardSectionItem[];
  activeTab: string;
}): string | null {
  if (input.reportTabs.length === 0) return null;

  if (input.reportTabs.some((tab) => tab.value === input.activeTab)) {
    return input.activeTab;
  }

  return input.reportTabs[0]?.value ?? null;
}

export function resolveMolecularTumorBoardSectionParamUpdate(input: {
  viewMode: MolecularTumorBoardViewMode;
  previousViewMode: MolecularTumorBoardViewMode | null;
  reportTabs: MolecularTumorBoardSectionItem[];
  activeTab: string;
  hasSelectedTask: boolean;
}): string | null | undefined {
  if (!input.hasSelectedTask) return null;

  if (input.viewMode === "clinical") {
    return resolveMolecularTumorBoardSectionSearchValue({
      reportTabs: input.reportTabs,
      activeTab: input.activeTab,
    });
  }

  if (input.previousViewMode === "clinical") {
    return null;
  }

  return undefined;
}

export function resolveMolecularTumorBoardReportUrlUpdate(input: {
  viewMode: MolecularTumorBoardViewMode;
  previousViewMode: MolecularTumorBoardViewMode | null;
  reportTabs: MolecularTumorBoardSectionItem[];
  activeTab: string;
  hasSelectedTask: boolean;
  currentView: string | null;
  currentSection: string | null;
}): { view: MolecularTumorBoardViewMode; section: string | null } | null {
  const sectionUpdate = resolveMolecularTumorBoardSectionParamUpdate(input);
  const section =
    sectionUpdate === undefined ? input.currentSection : sectionUpdate;

  if (
    input.currentView === input.viewMode &&
    section === input.currentSection
  ) {
    return null;
  }

  return { view: input.viewMode, section };
}

/** Terminal refreshes must reload the result and manifest before polling stops. */
export function isMolecularTumorBoardRefreshCompleted(
  result: unknown,
): boolean {
  if (!result || typeof result !== "object") return false;
  const response = result as Record<string, unknown>;
  return (
    response.success === true &&
    response.refreshed === true &&
    response.status === "completed"
  );
}
