import {
  type AnalysisReportEngine,
  type AnalysisReportVersions,
  getAnalysisReportVersions,
  resolveAnalysisReportCompatibility,
} from "./versioning";

export type AnalysisReportUpgradeGrant = {
  id: string;
  engine: AnalysisReportEngine;
  legacyArtifactId: string;
  patientId: string;
  actorId: string;
  targetPromptVersion: number;
  targetSchemaVersion: number;
  status: "active" | "consumed";
  jobId: string | null;
  paymentRecordId: string | null;
  scheduleLeaseToken: string | null;
  lastError: string | null;
  consumedAt: string | null;
};

type CreateUpgradeGrantInput = Pick<
  AnalysisReportUpgradeGrant,
  | "engine"
  | "legacyArtifactId"
  | "patientId"
  | "actorId"
  | "targetPromptVersion"
  | "targetSchemaVersion"
>;

export type AnalysisReportUpgradeStore = {
  getOrCreate(
    input: CreateUpgradeGrantInput,
  ): Promise<AnalysisReportUpgradeGrant>;
  getById(id: string): Promise<AnalysisReportUpgradeGrant | null>;
  claimScheduling(id: string, scheduleLeaseToken: string): Promise<boolean>;
  ensureFreeUpgradePayment(
    id: string,
    metadata: {
      paymentStatus: "free_upgrade";
      creditsCharged: 0;
      engine: AnalysisReportEngine;
      legacyArtifactId: string;
      targetPromptVersion: number;
      targetSchemaVersion: number;
      actorId: string;
    },
  ): Promise<string>;
  attachJob(
    id: string,
    input: {
      jobId: string;
      paymentRecordId: string;
      scheduleLeaseToken: string;
    },
  ): Promise<AnalysisReportUpgradeGrant>;
  releaseFailedSchedule(
    id: string,
    input: { scheduleLeaseToken: string; error: string },
  ): Promise<void>;
  consume(
    id: string,
    input: { jobId: string; completedAt: string },
  ): Promise<AnalysisReportUpgradeGrant | null>;
};

export type AnalysisReportUpgradeDependencyResult =
  | { ready: true }
  | {
      ready: false;
      dependencyEngine: AnalysisReportEngine;
      dependencyArtifactId: string | null;
      dependencyJobId?: string | null;
      dependencyStatus?: AnalysisReportUpgradeResult["status"];
    };

export type AnalysisReportUpgradeResult = {
  status: "scheduled" | "active" | "consumed";
  grantId: string;
  jobId: string | null;
  paymentRecordId: string | null;
  paymentStatus: "free_upgrade";
  creditsCharged: 0;
  targetPromptVersion: number;
  targetSchemaVersion: number;
};

export class AnalysisReportUpgradeError extends Error {
  constructor(
    public readonly code:
      | "forbidden"
      | "report_upgrade_not_required"
      | "unsupported_report_version"
      | "report_dependency_upgrade_required"
      | "report_upgrade_conflict",
    message: string,
    public readonly details?: Record<string, unknown>,
  ) {
    super(message);
    this.name = "AnalysisReportUpgradeError";
  }
}

function toResult(
  grant: AnalysisReportUpgradeGrant,
  status: AnalysisReportUpgradeResult["status"],
): AnalysisReportUpgradeResult {
  return {
    status,
    grantId: grant.id,
    jobId: grant.jobId,
    paymentRecordId: grant.paymentRecordId,
    paymentStatus: "free_upgrade",
    creditsCharged: 0,
    targetPromptVersion: grant.targetPromptVersion,
    targetSchemaVersion: grant.targetSchemaVersion,
  };
}

export async function requestAnalysisReportUpgrade(input: {
  engine: AnalysisReportEngine;
  legacyArtifactId: string;
  patientId: string;
  actorId: string;
  authorized: boolean;
  sourceVersions: Partial<AnalysisReportVersions>;
  store: AnalysisReportUpgradeStore;
  ensureDependencies: () => Promise<AnalysisReportUpgradeDependencyResult>;
  schedule: (input: {
    grantId: string;
    paymentRecordId: string;
    paymentStatus: "free_upgrade";
    creditsCharged: 0;
    sourceArtifactId: string;
    promptVersion: number;
    schemaVersion: number;
  }) => Promise<{ jobId: string }>;
}): Promise<AnalysisReportUpgradeResult> {
  if (!input.authorized) {
    throw new AnalysisReportUpgradeError(
      "forbidden",
      "The actor is not authorized to upgrade this report",
    );
  }

  const compatibility = resolveAnalysisReportCompatibility(
    input.engine,
    input.sourceVersions,
  );
  if (compatibility.compatibility === "current") {
    throw new AnalysisReportUpgradeError(
      "report_upgrade_not_required",
      "The report already uses the current contract",
    );
  }
  if (compatibility.compatibility === "unsupported") {
    throw new AnalysisReportUpgradeError(
      "unsupported_report_version",
      "The report uses a newer unsupported contract",
    );
  }

  const dependency = await input.ensureDependencies();
  if (!dependency.ready) {
    throw new AnalysisReportUpgradeError(
      "report_dependency_upgrade_required",
      "A current dependency must be generated before this report",
      dependency,
    );
  }

  const grant = await input.store.getOrCreate({
    engine: input.engine,
    legacyArtifactId: input.legacyArtifactId,
    patientId: input.patientId,
    actorId: input.actorId,
    targetPromptVersion: compatibility.targetPromptVersion,
    targetSchemaVersion: compatibility.targetSchemaVersion,
  });

  if (
    grant.patientId !== input.patientId ||
    grant.engine !== input.engine ||
    grant.legacyArtifactId !== input.legacyArtifactId
  ) {
    throw new AnalysisReportUpgradeError(
      "report_upgrade_conflict",
      "The upgrade grant does not match the requested artifact",
    );
  }
  if (grant.status === "consumed") {
    return toResult(grant, "consumed");
  }
  if (grant.jobId || grant.scheduleLeaseToken) {
    return toResult(grant, "active");
  }

  const scheduleLeaseToken = crypto.randomUUID();
  const claimed = await input.store.claimScheduling(
    grant.id,
    scheduleLeaseToken,
  );
  if (!claimed) {
    const current = await input.store.getById(grant.id);
    if (!current) {
      throw new AnalysisReportUpgradeError(
        "report_upgrade_conflict",
        "The upgrade grant disappeared during scheduling",
      );
    }
    return toResult(
      current,
      current.status === "consumed" ? "consumed" : "active",
    );
  }

  const paymentRecordId = await input.store.ensureFreeUpgradePayment(grant.id, {
    paymentStatus: "free_upgrade",
    creditsCharged: 0,
    engine: input.engine,
    legacyArtifactId: input.legacyArtifactId,
    targetPromptVersion: compatibility.targetPromptVersion,
    targetSchemaVersion: compatibility.targetSchemaVersion,
    actorId: input.actorId,
  });

  try {
    const scheduled = await input.schedule({
      grantId: grant.id,
      paymentRecordId,
      paymentStatus: "free_upgrade",
      creditsCharged: 0,
      sourceArtifactId: input.legacyArtifactId,
      promptVersion: compatibility.targetPromptVersion,
      schemaVersion: compatibility.targetSchemaVersion,
    });
    const attached = await input.store.attachJob(grant.id, {
      jobId: scheduled.jobId,
      paymentRecordId,
      scheduleLeaseToken,
    });
    return toResult(attached, "scheduled");
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    await input.store.releaseFailedSchedule(grant.id, {
      scheduleLeaseToken,
      error: message,
    });
    throw error;
  }
}

export async function completeAnalysisReportUpgrade(input: {
  store: AnalysisReportUpgradeStore;
  grantId: string;
  jobId: string;
  generatedVersions: AnalysisReportVersions;
  completedAt: string;
}): Promise<AnalysisReportUpgradeGrant> {
  const grant = await input.store.getById(input.grantId);
  if (!grant) {
    throw new AnalysisReportUpgradeError(
      "report_upgrade_conflict",
      "The upgrade grant does not exist",
    );
  }
  const target = getAnalysisReportVersions(grant.engine);
  if (
    input.generatedVersions.promptVersion !== target.promptVersion ||
    input.generatedVersions.schemaVersion !== target.schemaVersion ||
    grant.targetPromptVersion !== target.promptVersion ||
    grant.targetSchemaVersion !== target.schemaVersion
  ) {
    throw new AnalysisReportUpgradeError(
      "report_upgrade_conflict",
      "An upgrade can only be consumed by the current target version",
    );
  }

  const consumed = await input.store.consume(grant.id, {
    jobId: input.jobId,
    completedAt: input.completedAt,
  });
  if (!consumed) {
    throw new AnalysisReportUpgradeError(
      "report_upgrade_conflict",
      "The completed job does not match the active upgrade grant",
    );
  }
  return consumed;
}
