export type MolecularTumorBoardTaskSelectionItem = {
  taskId: string;
};

export type MolecularTumorBoardSectionItem = {
  value: string;
};

export type MolecularTumorBoardViewMode = "simple" | "clinical";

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
  sectionParam: string | null;
  reportTabs: MolecularTumorBoardSectionItem[];
}): MolecularTumorBoardViewMode {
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
