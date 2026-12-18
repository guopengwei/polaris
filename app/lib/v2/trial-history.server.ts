// Offline fixture reviews only. No Worker imports this module and no
// receipt here admits paid work, publishes a result or enables a provider.
import { z } from "zod";
import { type Actor, CareError } from "./care.server";
import { checkTrialRows, discussionLanguage } from "./qualification.server";
import { hash, storeOutput } from "./records.server";
import {
  type BoardPackage,
  withReviewedSources,
} from "./report-sources.server";
import { type TrialPacket, trialFindings } from "./trial.server";

type Review = {
  family: "trial";
  registry: Parameters<typeof checkTrialRows>[1];
  frame: Parameters<typeof checkTrialRows>[0];
  packet: TrialPacket;
  requested: string;
};
const id = z.string().min(1).max(80);
const disposition = z.strictObject({
  review: id,
  prior: id.nullable(),
  code: z.enum(["discuss", "defer", "request-evidence"]),
  reason: z.enum(["site-unconfirmed", "missing-evidence", "review-needed"]),
});
type Disposition = z.infer<typeof disposition>;
type Entry = Disposition & {
  id: string;
  ordinal: number;
  actor: string;
  recorded: number;
  digest: string;
};
type Sources = BoardPackage["pathology"][];
const digestOf = (data: unknown) =>
  hash(new TextEncoder().encode(JSON.stringify(data)).buffer);
const keyPattern = /^[a-zA-Z0-9_-]{1,80}$/;

async function qualify(
  job: Review,
  sources: Sources,
  patient: string,
  snapshot: string,
) {
  if (
    job.family !== "trial" ||
    job.packet.input.snapshot.patientId !== patient ||
    job.packet.input.snapshot.id !== snapshot ||
    !/^[a-z]{2,3}(-[A-Za-z0-9]+)*$/.test(job.requested)
  )
    throw new CareError(409);
  const { proof } = await trialFindings(job.packet, job.registry, sources);
  checkTrialRows(job.frame, job.registry, sources, proof);
  return discussionLanguage(job.requested);
}

async function commit(
  db: D1Database,
  actor: Actor,
  caseId: string,
  key: string,
  kind: "trialReview" | "trialDisposition",
  digest: string,
  input: unknown,
) {
  if (!keyPattern.test(key)) throw new CareError(400);
  const event = crypto.randomUUID();
  try {
    await db
      .prepare(
        "INSERT INTO trial_review_command(id,case_id,actor,session_id,request_key,kind,digest,input) VALUES(?,?,?,?,?,?,?,?)",
      )
      .bind(
        event,
        caseId,
        actor.id,
        actor.session,
        key,
        kind,
        digest,
        JSON.stringify(input),
      )
      .run();
    return event;
  } catch (error) {
    // Re-authorize even after an uncertain write. A fresh grant cannot
    // recover the idempotency receipt of an earlier assignment.
    const prior = await db
      .prepare(`SELECT e.id,e.kind,e.digest FROM care_events e
 LEFT JOIN trial_dispositions d ON d.id=e.id
 JOIN permitted_trial_reviews r ON r.id=coalesce(d.review,e.id) AND r.case_id=e.case_id AND r.actor=e.actor
 JOIN verified_case_sessions s ON s.actor=r.actor AND s.case_id=r.case_id AND s.grant_id=r.grant_id
 WHERE e.actor=? AND s.session_id=? AND e.case_id=? AND e.request_key=?`)
      .bind(actor.id, actor.session, caseId, key)
      .first<{ id: string; kind: string; digest: string }>();
    if (prior?.kind === kind && prior.digest === digest) return prior.id;
    if (/access_lost/.test(String(error))) throw new CareError(404);
    if (/stale_case|UNIQUE constraint/.test(String(error)))
      throw new CareError(409);
    throw new CareError(503);
  }
}
export async function recordTrialReview(
  db: D1Database,
  bucket: R2Bucket,
  actor: Actor,
  caseId: string,
  key: string,
  ids: readonly string[],
  input: Review,
) {
  if (!keyPattern.test(key)) throw new CareError(400);
  const job = structuredClone(input);
  const assignments = [...ids];
  return withReviewedSources(
    db,
    actor,
    caseId,
    assignments,
    async (sources) => {
      const snapshot = job.packet.input.snapshot.id;
      const patient = await db
        .prepare("SELECT patient FROM care_cases WHERE id=?")
        .bind(caseId)
        .first<string>("patient");
      if (!patient) throw new CareError(404);
      const language = await qualify(job, sources, patient, snapshot);
      const value = {
        schema: "trial-review/1",
        caseId,
        actor: actor.id,
        assignments,
        job,
        language,
      };
      const file = await storeOutput(
        db,
        bucket,
        caseId,
        "trial-reviews",
        "payload.json",
        value,
      );
      return commit(db, actor, caseId, key, "trialReview", file.digest, {
        snapshot,
        assignments,
        registry: job.registry.id,
      });
    },
  );
}

export async function openTrialReview(
  db: D1Database,
  bucket: R2Bucket,
  actor: Actor,
  caseId: string,
  review: string,
) {
  const row = await db
    .prepare(`SELECT r.assignments,r.snapshot,r.registry,r.digest,r.object_key,c.patient
 FROM permitted_trial_reviews r JOIN care_cases c ON c.id=r.case_id
 JOIN verified_case_sessions s ON s.case_id=r.case_id AND s.grant_id=r.grant_id
 WHERE r.actor=? AND s.session_id=? AND r.case_id=? AND r.id=?`)
    .bind(actor.id, actor.session, caseId, review)
    .first<{
      assignments: string;
      snapshot: string;
      registry: string;
      digest: string;
      object_key: string;
      patient: string;
    }>();
  if (!row) throw new CareError(404);
  const assignments = z
    .array(id)
    .min(1)
    .max(12)
    .parse(JSON.parse(row.assignments));
  return withReviewedSources(
    db,
    actor,
    caseId,
    assignments,
    async (sources) => {
      if (
        row.object_key !==
        "cases/" + caseId + "/trial-reviews/" + row.digest + "/payload.json"
      )
        throw new CareError(409);
      const bytes = await (await bucket.get(row.object_key))?.arrayBuffer();
      if (!bytes || (await hash(bytes)) !== row.digest)
        throw new CareError(409);
      const data = JSON.parse(new TextDecoder().decode(bytes));
      const job: Review = data.job;
      if (
        data.schema !== "trial-review/1" ||
        data.caseId !== caseId ||
        data.actor !== actor.id ||
        JSON.stringify(data.assignments) !== row.assignments ||
        job.registry.id !== row.registry
      )
        throw new CareError(409);
      const language = await qualify(job, sources, row.patient, row.snapshot);
      if (JSON.stringify(data.language) !== JSON.stringify(language))
        throw new CareError(409);
      const history = (
        await db
          .prepare(`SELECT d.id,d.review,d.prior,d.ordinal,d.code,d.reason,e.actor,e.recorded,e.digest,e.kind
 FROM trial_dispositions d JOIN care_events e ON e.id=d.id AND e.case_id=d.case_id
 WHERE d.review=? AND d.case_id=? ORDER BY d.ordinal`)
          .bind(review, caseId)
          .all<Entry & { kind: string }>()
      ).results;
      for (const [i, e] of history.entries()) {
        const choice = disposition.parse({
          review,
          prior: e.prior,
          code: e.code,
          reason: e.reason,
        });
        if (
          e.kind !== "trialDisposition" ||
          e.actor !== actor.id ||
          e.ordinal !== i + 1 ||
          e.prior !== (history[i - 1]?.id ?? null) ||
          e.digest !== (await digestOf(choice))
        )
          throw new CareError(409);
      }
      return { job, sources, digest: row.digest, history, language };
    },
  );
}

export async function appendDisposition(
  db: D1Database,
  bucket: R2Bucket,
  actor: Actor,
  caseId: string,
  key: string,
  raw: Disposition,
) {
  const choice = disposition.safeParse(raw);
  if (!choice.success) throw new CareError(400);
  await openTrialReview(db, bucket, actor, caseId, choice.data.review);
  return commit(
    db,
    actor,
    caseId,
    key,
    "trialDisposition",
    await digestOf(choice.data),
    choice.data,
  );
}
