import type {
  SecondOpinionJobView,
  SecondOpinionReportView,
} from "~/lib/queries/second-opinion.server";
export type SecondOpinionWorkspaceData = {
  patient: { name: string | null };
  reports: SecondOpinionReportView[];
  reportHistory?: {
    page: number;
    hasOlder: boolean;
    latestReport: SecondOpinionReportView | null;
  };
  jobs: SecondOpinionJobView[];
  conditionLabel: string | null;
  hasLanguageMismatchData: boolean;
  metaTitle: string;
  latestSnapshotHash: string | null;
  latestSnapshotDataHash: string | null;
  snapshotMetaByHash: Record<
    string,
    { documentCount: number; dataHash: string | null }
  >;
  analysisReportV2Enabled: boolean;
};

export type SecondOpinionActionData =
  | {
      success: true;
      intent: "second-opinion";
      guidelineId: string;
      jobId?: string;
      cached?: boolean;
    }
  | {
      success: false;
      intent?: string;
      error:
        | "missing_guideline"
        | "server_configuration_error"
        | "unexpected_error"
        | "unknown_intent"
        | string;
    }
  | {
      success: false;
      intent: "second-opinion";
      error: "payment_required";
      creditBalance: number;
      freeTrialRemaining: number;
    };

export type SecondOpinionScope =
  | { kind: "patient" }
  | { kind: "proxy"; patientId: string };
export type SnapshotEvidence = Pick<
  SecondOpinionWorkspaceData,
  "latestSnapshotDataHash" | "latestSnapshotHash" | "snapshotMetaByHash"
>;

export function getWorkspacePresentation(scope: SecondOpinionScope) {
  if (scope.kind === "proxy") {
    const id = encodeURIComponent(scope.patientId);
    return {
      canRunAdvancedAnalysis: true,
      canViewCandid: true,
      defaultView: "clinical" as const,
      explorePath: `/dashboard/managed-patients/${id}/explore`,
      secondOpinionJobsPollUrl: `/api/poll/second-opinion-jobs?patientId=${id}`,
    };
  }
  return {
    canRunAdvancedAnalysis: false,
    canViewCandid: false,
    defaultView: "simple" as const,
    explorePath: "/dashboard/explore",
    secondOpinionJobsPollUrl: "/api/poll/second-opinion-jobs",
  };
}

export function formatRelative(
  date: string | Date | number | null | undefined,
  unknownLabel: string,
  formatRelativeTime: (isoString: string) => string,
) {
  if (!date) {
    return unknownLabel;
  }
  try {
    const dateString =
      typeof date === "number"
        ? new Date(date).toISOString()
        : date instanceof Date
          ? date.toISOString()
          : date;
    return formatRelativeTime(dateString);
  } catch {
    return unknownLabel;
  }
}

export function getSecondOpinionReportPage(url: string): number {
  const raw = new URL(url).searchParams.get("reportPage") ?? "";
  return /^\d{1,7}$/.test(raw) ? Number(raw) : 0;
}
