import {
  type AnalysisReportManifestV2,
  analysisReportManifestV2Schema,
} from "./manifest";
import {
  type AnalysisReportCompatibility,
  type AnalysisReportEngine,
  resolveAnalysisReportCompatibility,
} from "./versioning";

export type AnalysisReportViewerState<T> = {
  artifactId: string;
  engine: AnalysisReportEngine;
  compatibility: AnalysisReportCompatibility;
  promptVersion: number;
  schemaVersion: number;
  targetPromptVersion: number;
  targetSchemaVersion: number;
  upgradeEligible: boolean;
  manifest: AnalysisReportManifestV2 | null;
  detail: T | null;
};

export type ReportUpgradeRequiredPayload = {
  ok: false;
  error: "report_upgrade_required";
  code: "report_upgrade_required";
  artifactId: string;
  engine: AnalysisReportEngine;
  promptVersion: number;
  schemaVersion: number;
  targetPromptVersion: number;
  targetSchemaVersion: number;
  upgradeEligible: true;
};

export function normalizeAnalysisReportForViewer<T>(input: {
  artifactId: string;
  engine: AnalysisReportEngine;
  promptVersion?: unknown;
  schemaVersion?: unknown;
  manifest?: unknown;
  detail: T | null;
  v2Enabled: boolean;
}): AnalysisReportViewerState<T> {
  const versions = resolveAnalysisReportCompatibility(input.engine, input);

  if (versions.compatibility === "current") {
    const manifest = analysisReportManifestV2Schema.safeParse(input.manifest);
    if (!manifest.success) {
      throw new Error(
        `Current report manifest failed validation: ${manifest.error.message}`,
      );
    }
    if (manifest.data.engine !== input.engine) {
      throw new Error("Current report manifest engine does not match artifact");
    }
    return {
      artifactId: input.artifactId,
      engine: input.engine,
      ...versions,
      upgradeEligible: false,
      manifest: manifest.data,
      detail: input.detail,
    };
  }

  const enhancedViewerBlocksDetail =
    input.v2Enabled || versions.compatibility === "unsupported";
  return {
    artifactId: input.artifactId,
    engine: input.engine,
    ...versions,
    upgradeEligible: input.v2Enabled && versions.compatibility === "legacy",
    manifest: null,
    detail: enhancedViewerBlocksDetail ? null : input.detail,
  };
}

export function buildReportUpgradeRequiredPayload(
  state: AnalysisReportViewerState<unknown>,
): ReportUpgradeRequiredPayload {
  if (state.compatibility !== "legacy" || !state.upgradeEligible) {
    throw new Error("Report is not eligible for an enhanced-viewer upgrade");
  }
  return {
    ok: false,
    error: "report_upgrade_required",
    code: "report_upgrade_required",
    artifactId: state.artifactId,
    engine: state.engine,
    promptVersion: state.promptVersion,
    schemaVersion: state.schemaVersion,
    targetPromptVersion: state.targetPromptVersion,
    targetSchemaVersion: state.targetSchemaVersion,
    upgradeEligible: true,
  };
}
