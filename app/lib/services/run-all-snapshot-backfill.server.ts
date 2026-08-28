import { sql } from "drizzle-orm";
import type { DrizzleD1Database } from "drizzle-orm/d1";
import type * as schema from "~/lib/database/schema";
import { supportAuditEntries } from "~/lib/database/schema";
import {
  PATIENT_SNAPSHOT_METADATA_SCHEMA_VERSION,
  parsePatientSnapshotMetadata,
} from "~/lib/documents/metadata-contracts";
import { DEFAULT_LANGUAGE, isLanguageCode } from "~/lib/i18n/config";
import { ensureLatestSnapshot } from "~/lib/services/patient-context.server";

type PolarisDb = DrizzleD1Database<typeof schema>;

type SnapshotBackfillCandidate = {
  snapshotId: string;
  patientId: string;
  schemaVersion: number;
  preferredLanguage: string | null;
};

export type RunAllSnapshotBackfillOptions = {
  write?: boolean;
  limit?: number;
  cursor?: string;
  adminUserId?: string;
  now?: Date;
};

export type RunAllSnapshotBackfillReport = {
  mode: "dry-run" | "write";
  candidateCount: number;
  candidateIds: string[];
  nextCursor: string | null;
  upgradedCount: number;
  resolvedCount: number;
  ambiguousCount: number;
  missingCount: number;
};

const MAX_BATCH_SIZE = 100;

function boundedLimit(limit: number | undefined): number {
  if (!Number.isSafeInteger(limit) || !limit || limit < 1) {
    return MAX_BATCH_SIZE;
  }
  return Math.min(limit, MAX_BATCH_SIZE);
}

async function selectCandidates(
  db: PolarisDb,
  options: Pick<RunAllSnapshotBackfillOptions, "cursor" | "limit">,
): Promise<SnapshotBackfillCandidate[]> {
  const cursor = options.cursor?.trim() ?? "";
  return db.all<SnapshotBackfillCandidate>(sql`
    with ranked_snapshots as (
      select
        snapshot.id as snapshot_id,
        snapshot.patient_id,
        snapshot.schema_version,
        row_number() over (
          partition by snapshot.patient_id
          order by
            snapshot.generated_at desc,
            snapshot.created_at desc,
            snapshot.id desc
        ) as snapshot_rank
      from patient_context_snapshots as snapshot
      where snapshot.snapshot_level = 'patient'
    )
    select
      ranked.snapshot_id as snapshotId,
      ranked.patient_id as patientId,
      ranked.schema_version as schemaVersion,
      account.preferredLanguage as preferredLanguage
    from ranked_snapshots as ranked
    join user as account on account.id = ranked.patient_id
    where ranked.snapshot_rank = 1
      and ranked.schema_version < ${PATIENT_SNAPSHOT_METADATA_SCHEMA_VERSION}
      and ranked.patient_id > ${cursor}
    order by ranked.patient_id asc
    limit ${boundedLimit(options.limit)}
  `);
}

export async function runRunAllSnapshotBackfill(
  db: PolarisDb,
  options: RunAllSnapshotBackfillOptions = {},
): Promise<RunAllSnapshotBackfillReport> {
  const write = options.write === true;
  if (write && !options.adminUserId) {
    throw new Error("run_all_snapshot_backfill_admin_required");
  }

  const candidates = await selectCandidates(db, options);
  const report: RunAllSnapshotBackfillReport = {
    mode: write ? "write" : "dry-run",
    candidateCount: candidates.length,
    candidateIds: candidates.map((candidate) => candidate.snapshotId),
    nextCursor: candidates.at(-1)?.patientId ?? null,
    upgradedCount: 0,
    resolvedCount: 0,
    ambiguousCount: 0,
    missingCount: 0,
  };
  if (!write) return report;

  for (const candidate of candidates) {
    const language = isLanguageCode(candidate.preferredLanguage)
      ? candidate.preferredLanguage
      : DEFAULT_LANGUAGE;
    const snapshot = await ensureLatestSnapshot(db, candidate.patientId, {
      language,
    });
    const metadata = parsePatientSnapshotMetadata(snapshot?.metadata);
    if (
      !snapshot ||
      snapshot.schemaVersion !== PATIENT_SNAPSHOT_METADATA_SCHEMA_VERSION ||
      metadata?.schemaVersion !== PATIENT_SNAPSHOT_METADATA_SCHEMA_VERSION
    ) {
      throw new Error(
        `run_all_snapshot_backfill_verification_failed:${candidate.snapshotId}`,
      );
    }

    const outcome = metadata.condition
      ? "resolved"
      : (metadata.conditionCandidates?.length ?? 0) > 1
        ? "ambiguous"
        : "missing";
    report[`${outcome}Count`] += 1;
    report.upgradedCount += 1;

    await db
      .insert(supportAuditEntries)
      .values({
        id: `run-all-snapshot-backfill:v3:${candidate.snapshotId}`,
        actorId: options.adminUserId ?? "",
        patientId: candidate.patientId,
        resourceType: "patient_snapshot",
        resourceId: snapshot.id,
        action: "backfilled_run_all_snapshot_v3",
        metadata: JSON.stringify({
          sourceSnapshotId: candidate.snapshotId,
          resultSnapshotId: snapshot.id,
          sourceSchemaVersion: candidate.schemaVersion,
          resultSchemaVersion: snapshot.schemaVersion,
          outcome,
        }),
        createdAt: options.now ?? new Date(),
      })
      .onConflictDoNothing({ target: supportAuditEntries.id });
  }

  return report;
}
