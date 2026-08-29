const dashboard = "/dashboard" as const;

function join(base: string, ...segments: string[]) {
  return [
    base.replace(/\/$/, ""),
    ...segments.map((segment) => segment.replace(/^\/|\/$/g, "")),
  ]
    .filter(Boolean)
    .join("/");
}

export function withQuery(path: string, query: string | URLSearchParams) {
  const value = typeof query === "string" ? query : query.toString();
  return value ? `${path}?${value}` : path;
}

export const patientRoutes = {
  home: () => dashboard,
  assistant: () => join(dashboard, "assistant"),
  explore: () => join(dashboard, "explore"),
  trials: () => join(dashboard, "trials"),
  trial: (nctId: string) => join(dashboard, "trials", nctId),
  guidelines: () => join(dashboard, "guidelines"),
  secondOpinion: () => join(dashboard, "second-opinion"),
  researchContribution: () => join(dashboard, "research-contribution"),
  researchContributionReceipt: (consentId: string) =>
    join(dashboard, "research-contribution", "receipt", consentId),
  deepSearch: () => join(dashboard, "deep-search"),
  molecularTumorBoard: () => join(dashboard, "molecular-tumor-board"),
  billing: () => "/settings/credits",
  documents: () => join(dashboard, "documents"),
  document: (documentId: string) => join(dashboard, "documents", documentId),
  messages: () => join(dashboard, "messages"),
  caregivers: () => join(dashboard, "caregivers"),
  timeline: () => join(dashboard, "timeline"),
  biomarkers: () => join(dashboard, "biomarkers"),
  selfReports: () => join(dashboard, "self-reports"),
  tasks: () => join(dashboard, "tasks"),
  reports: () => join(dashboard, "reports"),
};

export const supportRoutes = {
  hub: () => join(dashboard, "support"),
  queue: () => join(dashboard, "support", "queue"),
  patients: () => join(dashboard, "support", "patients"),
  tasks: () => join(dashboard, "support", "tasks"),
  messages: () => join(dashboard, "support", "messages"),
  reports: () => join(dashboard, "support", "reports"),
};

const supportPatientBase = (patientId: string) =>
  join(dashboard, "support", "patients", patientId);

export const supportPatientRoutes = {
  workspace: supportPatientBase,
  documents: (patientId: string) =>
    join(supportPatientBase(patientId), "documents"),
  documentPreview: (patientId: string, documentId: string) =>
    join(supportPatientBase(patientId), "documents", documentId, "preview"),
  messages: (patientId: string) =>
    join(supportPatientBase(patientId), "messages"),
  tasks: (patientId: string) => join(supportPatientBase(patientId), "tasks"),
  reports: (patientId: string) =>
    join(supportPatientBase(patientId), "reports"),
  professionalTools: (patientId: string) =>
    join(supportPatientBase(patientId), "professional-tools"),
  taskActivity: (patientId: string, taskId: string) =>
    join(supportPatientBase(patientId), "tasks", taskId, "activity"),
  access: (patientId: string) => join(supportPatientBase(patientId), "access"),
  researchContribution: (patientId: string) =>
    join(supportPatientBase(patientId), "research-contribution"),
  researchContributionReceipt: (patientId: string, consentId: string) =>
    join(
      supportPatientBase(patientId),
      "research-contribution",
      "receipt",
      consentId,
    ),
  guidelines: (patientId: string) =>
    join(supportPatientBase(patientId), "guidelines"),
  trials: (patientId: string) => join(supportPatientBase(patientId), "trials"),
  biomarkers: (patientId: string) =>
    join(supportPatientBase(patientId), "biomarkers"),
  timeline: (patientId: string) =>
    join(supportPatientBase(patientId), "timeline"),
  assistant: (patientId: string) =>
    join(supportPatientBase(patientId), "assistant"),
  selfReports: (patientId: string) =>
    join(supportPatientBase(patientId), "self-reports"),
  deepSearch: (patientId: string) =>
    join(supportPatientBase(patientId), "deep-search"),
  secondOpinion: (patientId: string) =>
    join(supportPatientBase(patientId), "second-opinion"),
  molecularTumorBoard: (patientId: string) =>
    join(supportPatientBase(patientId), "molecular-tumor-board"),
};

const managedPatientBase = (proxyPatientId: string) =>
  join(dashboard, "managed-patients", proxyPatientId);

export const managedPatientRoutes = {
  workspace: managedPatientBase,
  documents: (proxyPatientId: string) =>
    join(managedPatientBase(proxyPatientId), "documents"),
  document: (proxyPatientId: string, documentId: string) =>
    join(managedPatientBase(proxyPatientId), "documents", documentId),
  biomarkers: (proxyPatientId: string) =>
    join(managedPatientBase(proxyPatientId), "biomarkers"),
  timeline: (proxyPatientId: string) =>
    join(managedPatientBase(proxyPatientId), "timeline"),
  tasks: (proxyPatientId: string) =>
    join(managedPatientBase(proxyPatientId), "tasks"),
  explore: (proxyPatientId: string) =>
    join(managedPatientBase(proxyPatientId), "explore"),
  guidelines: (proxyPatientId: string) =>
    join(managedPatientBase(proxyPatientId), "guidelines"),
  trials: (proxyPatientId: string) =>
    join(managedPatientBase(proxyPatientId), "trials"),
  trial: (proxyPatientId: string, nctId: string) =>
    join(managedPatientBase(proxyPatientId), "trials", nctId),
  deepSearch: (proxyPatientId: string) =>
    join(managedPatientBase(proxyPatientId), "deep-search"),
  secondOpinion: (proxyPatientId: string) =>
    join(managedPatientBase(proxyPatientId), "second-opinion"),
  molecularTumorBoard: (proxyPatientId: string) =>
    join(managedPatientBase(proxyPatientId), "molecular-tumor-board"),
  selfReports: (proxyPatientId: string) =>
    join(managedPatientBase(proxyPatientId), "self-reports"),
  assistant: (proxyPatientId: string) =>
    join(managedPatientBase(proxyPatientId), "assistant"),
  settings: (proxyPatientId: string) =>
    join(managedPatientBase(proxyPatientId), "settings"),
};
