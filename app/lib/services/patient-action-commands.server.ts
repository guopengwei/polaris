import { getRuntimeEnv } from "@workers/shared/bindings";
import { and, eq } from "drizzle-orm";
import { sha256Hex } from "~/lib/crypto/hash";
import { db } from "~/lib/database/db.server";
import {
  patientResolutionCommands,
  patientResolutionPhases,
} from "~/lib/database/schema";
import { recordPatientActionMetric } from "./patient-action-metrics.server";
import {
  getNextPatientRetryTime,
  getPatientRecoveryRootIssue,
} from "./patient-recovery-lineage.server";
import type { PatientWorkspaceAccess } from "./patient-workspace-access.server";

export function reviewerAuthority(access: PatientWorkspaceAccess) {
  if (access.actor.mode === "patient") return "patient-confirmed";
  if (access.actor.mode === "administrator") return "administrator-confirmed";
  if (access.actor.isProfessional) return "clinician-verified";
  return "caregiver-confirmed";
}

export class ResolutionSourceChangedError extends Error {}

export type ResolutionCommand = typeof patientResolutionCommands.$inferSelect;

export async function appendResolutionPhase(
  commandId: string,
  phase: typeof patientResolutionPhases.$inferInsert.phase,
  links: { snapshotId?: string | null; refreshId?: string | null } = {},
) {
  await db
    .insert(patientResolutionPhases)
    .values({
      id: `${commandId}:${phase}`,
      commandId,
      phase,
      ...links,
      createdAt: new Date(),
    })
    .onConflictDoNothing();
}

export async function getResolutionPhase(
  commandId: string,
  phase: typeof patientResolutionPhases.$inferInsert.phase,
) {
  return db.query.patientResolutionPhases.findFirst({
    where: and(
      eq(patientResolutionPhases.commandId, commandId),
      eq(patientResolutionPhases.phase, phase),
    ),
  });
}

/** One guarded INSERT owns both concurrency and patient-shared recovery quotas. */
export async function claimResolutionCommand(
  input: Omit<
    typeof patientResolutionCommands.$inferInsert,
    "id" | "commandHash" | "createdAt"
  >,
  now = new Date(),
  providerRetryAt?: Date | null,
): Promise<ResolutionCommand> {
  const commandHash = await sha256Hex(
    JSON.stringify({
      issueId: input.issueId,
      actorId: input.actorId,
      decision: input.decision,
      revision: input.sourceRevision,
      fingerprint: input.sourceFingerprint,
      kind: input.commandKind,
    }),
  );
  const existing = await db.query.patientResolutionCommands.findFirst({
    where: and(
      eq(patientResolutionCommands.patientId, input.patientId),
      eq(patientResolutionCommands.idempotencyKey, input.idempotencyKey),
    ),
  });
  if (existing) {
    if (existing.commandHash !== commandHash)
      throw new Response("idempotency_conflict", { status: 409 });
    return existing;
  }
  const id = crypto.randomUUID();
  const retry = input.commandKind === "retry";
  const createdAt = Math.floor(now.getTime() / 1000);
  const rootIssueId = retry
    ? await getPatientRecoveryRootIssue(input.patientId, input.issueId)
    : input.issueId;
  const result = await getRuntimeEnv()
    .DB.prepare(`
    WITH resolution_source AS (SELECT ? AS issue_id, ? AS patient_id, json_extract(?, '$.updatedAtMillis') AS pdf_millis)
    INSERT INTO patient_resolution_commands
      (id, patient_id, issue_id, actor_id, reviewer_authority, decision, evidence_references, source_revision, source_fingerprint, idempotency_key, command_hash, command_kind, created_at)
    SELECT ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ? FROM resolution_source
    WHERE NOT EXISTS (SELECT 1 FROM patient_resolution_commands c
      WHERE c.issue_id = ? AND c.source_revision = ? AND c.command_kind <> 'draft' AND ? <> 'draft')
      AND (
        ? = 'draft' OR
        (? LIKE 'review:%' AND EXISTS (SELECT 1 FROM clinical_review_tasks t WHERE 'review:' || t.id = ? AND t.patient_id = ? AND t.revision = ? AND (t.status IN ('open', 'claimed') OR (t.status = 'resolved' AND json_extract(?, '$.type') = 'condition' AND t.kind IN ('condition_ambiguity', 'missing_condition_evidence'))))) OR
        (? LIKE 'document:%' AND EXISTS (SELECT 1 FROM documents d WHERE 'document:' || d.id = ? AND d.patient_id = ? AND d.status_version = ?)) OR
        (? LIKE 'pdf:%' AND (
          EXISTS (SELECT 1 FROM guideline_analysis_runs p WHERE 'pdf:guideline:' || p.id = resolution_source.issue_id AND p.patient_id = resolution_source.patient_id AND p.updated_at IN (resolution_source.pdf_millis, resolution_source.pdf_millis / 1000.0) AND p.status = 'completed') OR
          EXISTS (SELECT 1 FROM second_opinion_reports p WHERE 'pdf:second-opinion:' || p.id = resolution_source.issue_id AND p.patient_id = resolution_source.patient_id AND p.updated_at IN (resolution_source.pdf_millis, resolution_source.pdf_millis / 1000.0) AND p.status = 'completed') OR
          EXISTS (SELECT 1 FROM deep_search_reports p WHERE 'pdf:deep-search:' || p.id = resolution_source.issue_id AND p.patient_id = resolution_source.patient_id AND p.updated_at IN (resolution_source.pdf_millis, resolution_source.pdf_millis / 1000.0) AND p.status = 'completed') OR
          EXISTS (SELECT 1 FROM molecular_tumor_board_reports p WHERE 'pdf:mtb:' || p.id = resolution_source.issue_id AND p.patient_id = resolution_source.patient_id AND p.updated_at IN (resolution_source.pdf_millis, resolution_source.pdf_millis / 1000.0) AND p.status = 'completed') OR
          EXISTS (SELECT 1 FROM trial_matching_jobs p WHERE 'pdf:trial-search:' || p.id = resolution_source.issue_id AND p.patient_id = resolution_source.patient_id AND COALESCE((SELECT created_at FROM trial_search_pdfs t WHERE t.id = p.id AND t.patient_id = p.patient_id AND t.prompt_version = p.prompt_version AND t.schema_version = p.schema_version), p.updated_at) IN (resolution_source.pdf_millis, resolution_source.pdf_millis / 1000.0) AND p.status = 'completed') OR
          EXISTS (SELECT 1 FROM llm_jobs p WHERE 'pdf:patient-education:' || p.id = resolution_source.issue_id AND p.patient_id = resolution_source.patient_id AND p.updated_at IN (resolution_source.pdf_millis, resolution_source.pdf_millis / 1000.0) AND p.status = 'completed' AND p.worker = 'pro-reports' AND p.job_type = 'patient_education')
        )) OR
        (? LIKE 'failure:%' AND EXISTS (SELECT 1 FROM case_refresh_items i INNER JOIN case_refreshes r ON r.id = i.refresh_id WHERE 'failure:' || i.id = ? AND r.patient_id = ? AND i.revision = ? AND i.status = 'failed'))
      )
      AND (? NOT IN ('resolve', 'retry') OR json_type(?, '$.snapshotId') IS NULL OR EXISTS (
        SELECT 1 FROM patient_snapshot_selection s
        WHERE s.dirty = 0 AND s.snapshot_id IS json_extract(?, '$.snapshotId')
          AND s.patient_id = ?
      ))
      AND (? = 0 OR (
        ? <= ?
        AND NOT EXISTS (SELECT 1 FROM patient_resolution_commands c WHERE COALESCE(json_extract(c.evidence_references, '$.recoveryRootIssueId'), c.issue_id) = ? AND c.command_kind = 'retry' AND c.created_at > ? - 300)
        AND (SELECT COUNT(*) FROM patient_resolution_commands c WHERE COALESCE(json_extract(c.evidence_references, '$.recoveryRootIssueId'), c.issue_id) = ? AND c.command_kind = 'retry' AND c.created_at > ? - 86400) < 3
        AND (SELECT COUNT(*) FROM patient_resolution_commands c WHERE c.patient_id = ? AND c.command_kind = 'retry' AND c.created_at > ? - 86400) < 10
      )) ON CONFLICT DO NOTHING
  `)
    .bind(
      input.issueId,
      input.patientId,
      input.issueId.startsWith("pdf:") ? input.decision : null,
      id,
      input.patientId,
      input.issueId,
      input.actorId,
      input.reviewerAuthority,
      input.decision,
      input.evidenceReferences,
      input.sourceRevision,
      input.sourceFingerprint,
      input.idempotencyKey,
      commandHash,
      input.commandKind,
      createdAt,
      input.issueId,
      input.sourceRevision,
      input.commandKind,
      input.commandKind,
      input.issueId,
      input.issueId,
      input.patientId,
      input.sourceRevision,
      input.decision,
      input.issueId,
      input.issueId,
      input.patientId,
      input.sourceRevision,
      input.issueId,
      input.issueId,
      input.issueId,
      input.patientId,
      input.sourceRevision,
      input.commandKind,
      input.evidenceReferences,
      input.evidenceReferences,
      input.patientId,
      retry ? 1 : 0,
      Math.floor((providerRetryAt?.getTime() ?? 0) / 1000),
      createdAt,
      rootIssueId,
      createdAt,
      rootIssueId,
      createdAt,
      input.patientId,
      createdAt,
    )
    .run();
  if (!result.meta.changes) {
    const winner = await db.query.patientResolutionCommands.findFirst({
      where: and(
        eq(patientResolutionCommands.patientId, input.patientId),
        eq(patientResolutionCommands.idempotencyKey, input.idempotencyKey),
      ),
    });
    if (winner?.commandHash === commandHash) return winner;
    const next = await getNextPatientRetryTime(
      input.patientId,
      input.issueId,
      now,
      providerRetryAt,
    );
    if (retry && next > now) {
      recordPatientActionMetric(
        "patient_action.retry.throttled",
        { kind: input.commandKind },
        { count: 1 },
      );
      throw new Response(
        JSON.stringify({
          error: "retry_limited",
          nextRetryAt: next.toISOString(),
        }),
        {
          status: 429,
          headers: {
            "Content-Type": "application/json",
            "Retry-After": String(
              Math.max(1, Math.ceil((next.getTime() - now.getTime()) / 1000)),
            ),
          },
        },
      );
    }
    throw new Response("stale_revision", { status: 409 });
  }
  return { ...input, id, commandHash, createdAt: new Date(createdAt * 1000) };
}
