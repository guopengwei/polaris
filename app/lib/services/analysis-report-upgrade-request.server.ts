import { and, desc, eq } from "drizzle-orm";
import {
  type AnalysisReportUpgradeDependencyResult,
  AnalysisReportUpgradeError,
  type AnalysisReportUpgradeResult,
  requestAnalysisReportUpgrade,
} from "~/lib/analysis-report/upgrade-grants";
import {
  type AnalysisReportEngine,
  isAnalysisReportV2Enabled,
  resolveAnalysisReportCompatibility,
} from "~/lib/analysis-report/versioning";
import { isCaregiverRole } from "~/lib/constants/roles";
import { db } from "~/lib/database/db.server";
import {
  deepSearchReports,
  guidelineAnalysisRuns,
  molecularTumorBoardReports,
  secondOpinionReports,
  trialMatchingJobs,
  userGuidelineSelections,
} from "~/lib/database/schema";
import type { GuidelineAnalysisAudience } from "~/lib/guideline/contract";
import { DEFAULT_LANGUAGE, isLanguageCode } from "~/lib/i18n/config";
import type { LanguageCode } from "~/lib/i18n/types";
import { hasCaregiverCapability } from "~/lib/services/caregiver-access.server";
import { deepSearchPermitted } from "~/lib/services/deep-search-scope.server";
import { triggerDeepSearch } from "~/lib/services/deep-search-worker.server";
import { enqueueGuidelineAnalysisJobWithReservedPayment } from "~/lib/services/guideline-worker.server";
import {
  getTumorBoardSources,
  startMolecularTumorBoardTask,
} from "~/lib/services/molecular-tumor-board.server";
import { ensureLatestSnapshot } from "~/lib/services/patient-context.server";
import { enqueueSecondOpinionJobWithReservedPayment } from "~/lib/services/second-opinion-worker.server";
import { triggerTrialMatchingJob } from "~/lib/services/trial-matching.worker.server";
import { createAnalysisReportUpgradeStore } from "./analysis-report-upgrade.server";

type UpgradeActor = {
  id: string;
  role: string | null | undefined;
};

type UpgradeArtifact = {
  id: string;
  engine: AnalysisReportEngine;
  patientId: string;
  promptVersion: number;
  schemaVersion: number;
  language: string;
  guidelineId?: string;
  audience?: GuidelineAnalysisAudience;
  questions?: string[];
  userQuery?: string;
  totalRounds?: number;
};

export async function requestPersistedAnalysisReportUpgrade(input: {
  env: Env;
  actor: UpgradeActor;
  engine: AnalysisReportEngine;
  artifactId: string;
}): Promise<AnalysisReportUpgradeResult> {
  if (input.engine === "deep_search" && !deepSearchPermitted(input.env)) {
    throw new AnalysisReportUpgradeError(
      "report_upgrade_not_required",
      "Deep Search upgrades are unavailable while Deep Search is disabled",
    );
  }
  if (!isAnalysisReportV2Enabled(input.env, input.engine)) {
    throw new AnalysisReportUpgradeError(
      "report_upgrade_not_required",
      "The enhanced report contract is not enabled for this engine",
    );
  }

  const artifact = await loadUpgradeArtifact(input.engine, input.artifactId);
  if (!artifact) {
    throw new Response("report_not_found", { status: 404 });
  }

  const authorized = await canManageAnalysisPatient(
    input.actor,
    artifact.patientId,
  );

  return requestAnalysisReportUpgrade({
    engine: artifact.engine,
    legacyArtifactId: artifact.id,
    patientId: artifact.patientId,
    actorId: input.actor.id,
    authorized,
    sourceVersions: artifact,
    store: createAnalysisReportUpgradeStore(),
    ensureDependencies: () =>
      ensureUpgradeDependencies(input.env, input.actor, artifact),
    schedule: async () => ({
      jobId: await scheduleUpgrade(input.env, input.actor, artifact),
    }),
  });
}

async function canManageAnalysisPatient(
  actor: UpgradeActor,
  patientId: string,
): Promise<boolean> {
  if (actor.id === patientId || actor.role === "admin") return true;
  if (!isCaregiverRole(actor.role)) return false;
  return hasCaregiverCapability({
    patientId,
    caregiverId: actor.id,
    requiredAccessLevel: "edit",
  });
}

async function loadUpgradeArtifact(
  engine: AnalysisReportEngine,
  artifactId: string,
): Promise<UpgradeArtifact | null> {
  if (engine === "guideline") {
    const row = await db.query.guidelineAnalysisRuns.findFirst({
      where: eq(guidelineAnalysisRuns.id, artifactId),
    });
    return row
      ? {
          id: row.id,
          engine,
          patientId: row.patientId,
          promptVersion: row.promptVersion,
          schemaVersion: row.schemaVersion,
          language: row.language,
          guidelineId: row.guidelineId,
          audience: row.audience,
        }
      : null;
  }

  if (engine === "second_opinion") {
    const row = await db.query.secondOpinionReports.findFirst({
      where: eq(secondOpinionReports.id, artifactId),
    });
    return row
      ? {
          id: row.id,
          engine,
          patientId: row.patientId,
          promptVersion: row.promptVersion,
          schemaVersion: row.schemaVersion,
          language: row.language,
          guidelineId: row.guidelineId,
          questions: parseStringArray(row.questions),
        }
      : null;
  }

  if (engine === "trial_matcher") {
    const row = await db.query.trialMatchingJobs.findFirst({
      where: eq(trialMatchingJobs.id, artifactId),
    });
    return row
      ? {
          id: row.id,
          engine,
          patientId: row.patientId,
          promptVersion: row.promptVersion,
          schemaVersion: row.schemaVersion,
          language: row.language,
        }
      : null;
  }

  if (engine === "deep_search") {
    const row = await db.query.deepSearchReports.findFirst({
      where: eq(deepSearchReports.id, artifactId),
    });
    const metadata = parseRecord(row?.metadata ?? null);
    return row
      ? {
          id: row.id,
          engine,
          patientId: row.patientId,
          promptVersion: row.promptVersion,
          schemaVersion: row.schemaVersion,
          language:
            typeof metadata?.language === "string" ? metadata.language : "en",
          userQuery: row.userQuery,
          totalRounds: row.totalRounds,
        }
      : null;
  }

  const row = await db.query.molecularTumorBoardReports.findFirst({
    where: eq(molecularTumorBoardReports.id, artifactId),
  });
  return row
    ? {
        id: row.id,
        engine,
        patientId: row.patientId,
        promptVersion: row.promptVersion,
        schemaVersion: row.schemaVersion,
        language: row.language,
      }
    : null;
}

async function ensureUpgradeDependencies(
  env: Env,
  actor: UpgradeActor,
  artifact: UpgradeArtifact,
): Promise<AnalysisReportUpgradeDependencyResult> {
  if (artifact.engine !== "trial_matcher") {
    return { ready: true };
  }

  const snapshot = await ensureLatestSnapshot(db, artifact.patientId, {
    language: normalizeLanguage(artifact.language),
  });
  if (!snapshot) return { ready: true };

  const guidelineId =
    artifact.guidelineId ??
    (
      await db.query.userGuidelineSelections.findFirst({
        where: eq(userGuidelineSelections.patientId, artifact.patientId),
      })
    )?.selectedGuidelineId;
  if (!guidelineId) return { ready: true };

  const current = await db.query.guidelineAnalysisRuns.findFirst({
    where: and(
      eq(guidelineAnalysisRuns.patientId, artifact.patientId),
      eq(guidelineAnalysisRuns.guidelineId, guidelineId),
      eq(guidelineAnalysisRuns.contextHash, snapshot.inputHash),
      eq(guidelineAnalysisRuns.promptVersion, 2),
      eq(guidelineAnalysisRuns.schemaVersion, 2),
      eq(guidelineAnalysisRuns.status, "completed"),
    ),
    orderBy: [desc(guidelineAnalysisRuns.generatedAt)],
  });
  if (current) return { ready: true };

  const dependency = await db.query.guidelineAnalysisRuns.findFirst({
    where: and(
      eq(guidelineAnalysisRuns.patientId, artifact.patientId),
      eq(guidelineAnalysisRuns.guidelineId, guidelineId),
    ),
    orderBy: [desc(guidelineAnalysisRuns.generatedAt)],
  });
  if (!dependency) {
    return artifact.engine === "trial_matcher"
      ? { ready: true }
      : {
          ready: false,
          dependencyEngine: "guideline",
          dependencyArtifactId: null,
        };
  }

  const compatibility = resolveAnalysisReportCompatibility(
    "guideline",
    dependency,
  );
  if (compatibility.compatibility !== "legacy") {
    return {
      ready: false,
      dependencyEngine: "guideline",
      dependencyArtifactId: dependency.id,
    };
  }

  const dependencyUpgrade = await requestPersistedAnalysisReportUpgrade({
    env,
    actor,
    engine: "guideline",
    artifactId: dependency.id,
  });
  return {
    ready: false,
    dependencyEngine: "guideline",
    dependencyArtifactId: dependency.id,
    dependencyJobId: dependencyUpgrade.jobId,
    dependencyStatus: dependencyUpgrade.status,
  };
}

async function scheduleUpgrade(
  env: Env,
  actor: UpgradeActor,
  artifact: UpgradeArtifact,
): Promise<string> {
  if (artifact.engine === "guideline") {
    const jobId = crypto.randomUUID();
    const result = await enqueueGuidelineAnalysisJobWithReservedPayment(env, {
      jobId,
      patientId: artifact.patientId,
      guidelineId: required(artifact.guidelineId, "guideline_id_missing"),
      audience: artifact.audience ?? "patient",
      force: true,
      language: artifact.language,
    });
    return result.jobId || jobId;
  }

  if (artifact.engine === "second_opinion") {
    const snapshot = await ensureLatestSnapshot(db, artifact.patientId, {
      language: normalizeLanguage(artifact.language),
    });
    const jobId = crypto.randomUUID();
    const result = await enqueueSecondOpinionJobWithReservedPayment(env, {
      jobId,
      patientId: artifact.patientId,
      guidelineId: required(artifact.guidelineId, "guideline_id_missing"),
      contextHash: snapshot?.inputHash,
      questions: artifact.questions,
      force: true,
      language: normalizeLanguage(artifact.language),
    });
    return result.jobId || jobId;
  }

  if (artifact.engine === "trial_matcher") {
    const jobId = crypto.randomUUID();
    const result = await triggerTrialMatchingJob(env, {
      patientId: artifact.patientId,
      requestedBy: actor.id,
      userRole: actor.role ?? "patient",
      jobId,
      paymentMode: "reserved",
      language: artifact.language,
    });
    return result.jobId;
  }

  if (artifact.engine === "deep_search") {
    const result = await triggerDeepSearch(env, {
      patientId: artifact.patientId,
      requestedBy: actor.id,
      userRole: actor.role ?? "patient",
      userQuery: required(artifact.userQuery, "search_query_missing"),
      totalRounds: artifact.totalRounds,
      language: normalizeLanguage(artifact.language),
      paymentMode: "reserved",
      generationDependencyKey: `upgrade:${artifact.id}`,
    });
    return result.reportId;
  }

  const sources = await getTumorBoardSources(artifact.patientId);
  const taskId = crypto.randomUUID();
  const result = await startMolecularTumorBoardTask(env, {
    patientId: artifact.patientId,
    billingUserId: actor.id,
    userRole: actor.role ?? "patient",
    sources,
    language: normalizeLanguage(artifact.language),
    force: true,
    taskId,
    paymentMode: "reserved",
  });
  return result.taskId;
}

function required(value: string | undefined, code: string): string {
  if (value?.trim()) return value;
  throw new Error(code);
}

function normalizeLanguage(value: string): LanguageCode {
  return isLanguageCode(value) ? value : DEFAULT_LANGUAGE;
}

function parseStringArray(value: string | null): string[] {
  try {
    const parsed: unknown = value ? JSON.parse(value) : [];
    return Array.isArray(parsed)
      ? parsed.filter((entry): entry is string => typeof entry === "string")
      : [];
  } catch {
    return [];
  }
}

function parseRecord(value: string | null): Record<string, unknown> | null {
  try {
    const parsed: unknown = value ? JSON.parse(value) : null;
    return parsed && typeof parsed === "object" && !Array.isArray(parsed)
      ? (parsed as Record<string, unknown>)
      : null;
  } catch {
    return null;
  }
}
