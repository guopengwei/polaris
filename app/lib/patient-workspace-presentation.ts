import type { TranslationDictionaryOverride } from "~/lib/i18n/types";
import type { PatientWorkspaceTab } from "~/lib/types/support";

export const PATIENT_WORKSPACE_TAB_SEGMENTS: Record<
  PatientWorkspaceTab,
  string | null
> = {
  summary: null,
  documents: "documents",
  messages: "messages",
  tasks: "tasks",
  reports: "reports",
  "professional-tools": "professional-tools",
  access: "access",
  "research-contribution": "research-contribution",
  guidelines: "guidelines",
  trials: "trials",
  biomarkers: "biomarkers",
  timeline: "timeline",
  assistant: "assistant",
  "self-reports": "self-reports",
  "deep-search": "deep-search",
  "second-opinion": "second-opinion",
  "molecular-tumor-board": "molecular-tumor-board",
};

export function resolvePatientWorkspaceTab(pathname: string) {
  const segments = pathname.split("/").filter(Boolean);
  const patientsIndex = segments.indexOf("patients");
  const managedPatientsIndex = segments.indexOf("managed-patients");
  const collectionIndex = Math.max(patientsIndex, managedPatientsIndex);
  const tabSegment =
    collectionIndex >= 0 ? (segments[collectionIndex + 2] ?? null) : null;
  const match = (
    Object.entries(PATIENT_WORKSPACE_TAB_SEGMENTS) as Array<
      [PatientWorkspaceTab, string | null]
    >
  ).find(([, segment]) => segment === tabSegment);
  return match?.[0] ?? "summary";
}

export function getPatientWorkspaceTabLabel(
  dictionary: TranslationDictionaryOverride,
  tab: PatientWorkspaceTab,
) {
  if (tab === "reports") {
    return dictionary.supportWorkspace?.layout?.categories?.clinical;
  }
  if (tab === "professional-tools") {
    return dictionary.dashboard?.caregiver?.professionalTools?.title;
  }
  return dictionary.supportWorkspace?.layout?.tabs?.[tab];
}
