import type { TranslationDictionaryOverride } from "~/lib/i18n/types";
import { supportPatientRoutes } from "~/lib/routes";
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
  const tabSegment = workspaceSegment(pathname)?.[1] ?? null;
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

function workspaceSegment(pathname: string) {
  return /^\/dashboard\/(?:support\/patients|managed-patients)\/[^/?#]+(?:\/([^/?#]+))?/u.exec(
    pathname,
  );
}

export function supportWorkspaceTabPath(
  patientId: string,
  tab: PatientWorkspaceTab,
) {
  const base = supportPatientRoutes.workspace(patientId);
  const segment = PATIENT_WORKSPACE_TAB_SEGMENTS[tab];
  return segment ? base + "/" + segment : base;
}

export function supportWorkspaceHeading(
  pathname: string,
  dictionary: TranslationDictionaryOverride,
) {
  if (
    !pathname.startsWith("/dashboard/support/patients/") ||
    !workspaceSegment(pathname)
  )
    return;
  if (workspaceSegment(pathname)?.[1] === "needs-attention")
    return dictionary.attention?.title;
  return getPatientWorkspaceTabLabel(
    dictionary,
    resolvePatientWorkspaceTab(pathname),
  );
}
