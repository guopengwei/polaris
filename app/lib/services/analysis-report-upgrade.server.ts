import { and, eq, isNull } from "drizzle-orm";

import {
  type AnalysisReportUpgradeGrant,
  type AnalysisReportUpgradeStore,
  completeAnalysisReportUpgrade,
} from "~/lib/analysis-report/upgrade-grants";
import type {
  AnalysisReportEngine,
  AnalysisReportVersions,
} from "~/lib/analysis-report/versioning";
import { type Database, db } from "~/lib/database/db.server";
import {
  analysisReportUpgradeGrants,
  jobPaymentRecords,
} from "~/lib/database/schema";
import type { ServiceType } from "~/lib/services/credits.server";

const SCHEDULE_LEASE_PREFIX = "scheduling:";

const serviceTypeByEngine = {
  guideline: "guideline_analysis",
  second_opinion: "second_opinion",
  trial_matcher: "trial_matcher",
  deep_search: "deep_search",
  molecular_tumor_board: "molecular_tumor_board",
} as const satisfies Record<AnalysisReportEngine, ServiceType>;

type UpgradeGrantRow = typeof analysisReportUpgradeGrants.$inferSelect;

function toIso(value: Date | null): string | null {
  return value?.toISOString() ?? null;
}

function mapGrant(row: UpgradeGrantRow): AnalysisReportUpgradeGrant {
  const isScheduling = row.jobId?.startsWith(SCHEDULE_LEASE_PREFIX) ?? false;
  return {
    id: row.id,
    engine: row.engine,
    legacyArtifactId: row.legacyArtifactId,
    patientId: row.patientId,
    actorId: row.actorId,
    targetPromptVersion: row.targetPromptVersion,
    targetSchemaVersion: row.targetSchemaVersion,
    status: row.status,
    jobId: isScheduling ? null : row.jobId,
    paymentRecordId: row.paymentRecordId,
    scheduleLeaseToken: isScheduling
      ? (row.jobId?.slice(SCHEDULE_LEASE_PREFIX.length) ?? null)
      : null,
    lastError: row.lastError,
    consumedAt: toIso(row.consumedAt),
  };
}

async function findGrantById(
  id: string,
  database: Database = db,
): Promise<UpgradeGrantRow | null> {
  return (
    (await database.query.analysisReportUpgradeGrants.findFirst({
      where: eq(analysisReportUpgradeGrants.id, id),
    })) ?? null
  );
}

export function createAnalysisReportUpgradeStore(
  database: Database = db,
): AnalysisReportUpgradeStore {
  return {
    async getOrCreate(input) {
      const now = new Date();
      await database
        .insert(analysisReportUpgradeGrants)
        .values({
          id: crypto.randomUUID(),
          patientId: input.patientId,
          actorId: input.actorId,
          engine: input.engine,
          legacyArtifactId: input.legacyArtifactId,
          targetPromptVersion: input.targetPromptVersion,
          targetSchemaVersion: input.targetSchemaVersion,
          status: "active",
          createdAt: now,
          updatedAt: now,
        })
        .onConflictDoNothing();

      const row = await database.query.analysisReportUpgradeGrants.findFirst({
        where: and(
          eq(analysisReportUpgradeGrants.engine, input.engine),
          eq(
            analysisReportUpgradeGrants.legacyArtifactId,
            input.legacyArtifactId,
          ),
          eq(
            analysisReportUpgradeGrants.targetPromptVersion,
            input.targetPromptVersion,
          ),
          eq(
            analysisReportUpgradeGrants.targetSchemaVersion,
            input.targetSchemaVersion,
          ),
        ),
      });
      if (!row) throw new Error("analysis_report_upgrade_grant_create_failed");
      return mapGrant(row);
    },

    async getById(id) {
      const row = await findGrantById(id, database);
      return row ? mapGrant(row) : null;
    },

    async claimScheduling(id, scheduleLeaseToken) {
      const rows = await database
        .update(analysisReportUpgradeGrants)
        .set({
          jobId: `${SCHEDULE_LEASE_PREFIX}${scheduleLeaseToken}`,
          lastError: null,
          updatedAt: new Date(),
        })
        .where(
          and(
            eq(analysisReportUpgradeGrants.id, id),
            eq(analysisReportUpgradeGrants.status, "active"),
            isNull(analysisReportUpgradeGrants.jobId),
          ),
        )
        .returning({ id: analysisReportUpgradeGrants.id });
      return rows.length === 1;
    },

    async ensureFreeUpgradePayment(id, metadata) {
      const grant = await findGrantById(id, database);
      if (!grant) throw new Error("analysis_report_upgrade_grant_not_found");
      if (grant.paymentRecordId) return grant.paymentRecordId;

      const paymentRecordId = crypto.randomUUID();
      const serviceType = serviceTypeByEngine[metadata.engine];
      const provisionalJobId = `analysis-upgrade:${id}`;
      const now = new Date();
      await database
        .insert(jobPaymentRecords)
        .values({
          id: paymentRecordId,
          userId: grant.actorId,
          serviceType,
          jobId: provisionalJobId,
          paymentStatus: "free_upgrade",
          reservationTransactionId: null,
          creditsCharged: 0,
          metadata: JSON.stringify({
            upgradeGrantId: id,
            sourceArtifactId: metadata.legacyArtifactId,
            targetPromptVersion: metadata.targetPromptVersion,
            targetSchemaVersion: metadata.targetSchemaVersion,
            actorId: metadata.actorId,
          }),
          createdAt: now,
          updatedAt: now,
        })
        .onConflictDoNothing();

      const payment = await database.query.jobPaymentRecords.findFirst({
        where: and(
          eq(jobPaymentRecords.serviceType, serviceType),
          eq(jobPaymentRecords.jobId, provisionalJobId),
        ),
      });
      if (!payment) throw new Error("free_upgrade_payment_create_failed");

      await database
        .update(analysisReportUpgradeGrants)
        .set({ paymentRecordId: payment.id, updatedAt: now })
        .where(
          and(
            eq(analysisReportUpgradeGrants.id, id),
            isNull(analysisReportUpgradeGrants.paymentRecordId),
          ),
        );
      const updated = await findGrantById(id, database);
      if (!updated?.paymentRecordId) {
        throw new Error("free_upgrade_payment_attach_failed");
      }
      return updated.paymentRecordId;
    },

    async attachJob(id, input) {
      const leaseValue = `${SCHEDULE_LEASE_PREFIX}${input.scheduleLeaseToken}`;
      const rows = await database
        .update(analysisReportUpgradeGrants)
        .set({
          jobId: input.jobId,
          paymentRecordId: input.paymentRecordId,
          lastError: null,
          updatedAt: new Date(),
        })
        .where(
          and(
            eq(analysisReportUpgradeGrants.id, id),
            eq(analysisReportUpgradeGrants.status, "active"),
            eq(analysisReportUpgradeGrants.jobId, leaseValue),
          ),
        )
        .returning();
      const row = rows[0];
      if (!row) throw new Error("analysis_report_upgrade_job_attach_failed");

      await database
        .update(jobPaymentRecords)
        .set({ jobId: input.jobId, updatedAt: new Date() })
        .where(eq(jobPaymentRecords.id, input.paymentRecordId));
      return mapGrant(row);
    },

    async releaseFailedSchedule(id, input) {
      await database
        .update(analysisReportUpgradeGrants)
        .set({ jobId: null, lastError: input.error, updatedAt: new Date() })
        .where(
          and(
            eq(analysisReportUpgradeGrants.id, id),
            eq(
              analysisReportUpgradeGrants.jobId,
              `${SCHEDULE_LEASE_PREFIX}${input.scheduleLeaseToken}`,
            ),
          ),
        );
    },

    async consume(id, input) {
      const rows = await database
        .update(analysisReportUpgradeGrants)
        .set({
          status: "consumed",
          consumedAt: new Date(input.completedAt),
          lastError: null,
          updatedAt: new Date(),
        })
        .where(
          and(
            eq(analysisReportUpgradeGrants.id, id),
            eq(analysisReportUpgradeGrants.status, "active"),
            eq(analysisReportUpgradeGrants.jobId, input.jobId),
          ),
        )
        .returning();
      return rows[0] ? mapGrant(rows[0]) : null;
    },
  };
}

export async function completePersistedAnalysisReportUpgrade(input: {
  grantId: string;
  jobId: string;
  generatedVersions: AnalysisReportVersions;
  completedAt?: string;
  database?: Database;
}) {
  return completeAnalysisReportUpgrade({
    store: createAnalysisReportUpgradeStore(input.database),
    grantId: input.grantId,
    jobId: input.jobId,
    generatedVersions: input.generatedVersions,
    completedAt: input.completedAt ?? new Date().toISOString(),
  });
}

export async function releaseFailedAnalysisReportUpgradeJob(input: {
  engine: AnalysisReportEngine;
  jobId: string;
  error: string;
  database?: Database;
}) {
  const database = input.database ?? db;
  await database
    .update(analysisReportUpgradeGrants)
    .set({ jobId: null, lastError: input.error, updatedAt: new Date() })
    .where(
      and(
        eq(analysisReportUpgradeGrants.engine, input.engine),
        eq(analysisReportUpgradeGrants.status, "active"),
        eq(analysisReportUpgradeGrants.jobId, input.jobId),
      ),
    );
}

export async function completePersistedAnalysisReportUpgradeByJob(input: {
  database: Database;
  engine: AnalysisReportEngine;
  jobId: string;
  generatedVersions: AnalysisReportVersions;
  completedAt?: string;
}) {
  const grant =
    await input.database.query.analysisReportUpgradeGrants.findFirst({
      where: and(
        eq(analysisReportUpgradeGrants.engine, input.engine),
        eq(analysisReportUpgradeGrants.jobId, input.jobId),
        eq(analysisReportUpgradeGrants.status, "active"),
      ),
    });
  if (!grant) return null;
  return completePersistedAnalysisReportUpgrade({
    database: input.database,
    grantId: grant.id,
    jobId: input.jobId,
    generatedVersions: input.generatedVersions,
    completedAt: input.completedAt,
  });
}
