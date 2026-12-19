import { z } from "zod";
import { type Actor, CareError } from "./care.server";
import { commandDigest } from "./command-digest";
import { guideCitations } from "./guide-evidence";

export type Patient = { db: D1Database; actor: Actor; caseId: string };
export const opaque = z.string().regex(/^[\w-]{1,80}$/);
export const language = z.enum(["en", "zh", "ar"]);
export const selection = {
  snapshot: opaque,
  decisions: z
    .array(opaque)
    .min(1)
    .max(8)
    .refine((ids) => new Set(ids).size === ids.length),
  language,
};
export function input<T>(schema: z.ZodType<T>, raw: unknown) {
  const result = schema.safeParse(raw);
  if (!result.success) throw new CareError(400);
  return result.data;
}
export const access =
  "SELECT 1 FROM insight_sessions s WHERE s.case_id=? AND s.session_id=? AND s.actor=?";
export const credentials = ({ caseId, actor }: Patient) => [
  caseId,
  actor.session,
  actor.id,
];
export async function patient(ctx: Patient) {
  const row = await ctx.db
    .prepare(
      "SELECT snapshot FROM insight_sessions s WHERE s.case_id=? AND s.session_id=? AND s.actor=?",
    )
    .bind(...credentials(ctx))
    .first<{ snapshot: string | null }>();
  if (!row) throw new CareError(404);
  return row.snapshot;
}

type Position = {
  decision: string;
  revision: number;
  start: number | null;
  filename: string | null;
  run: string | null;
};
export type Run = {
  decision: string;
  version: string;
  key: string;
  digest: string;
  empty: boolean;
};
export async function evidence(ctx: Patient, expected?: string | null) {
  const row = await ctx.db
    .prepare(`SELECT s.snapshot,g.citations,g.accepted,g.omitted,
 (SELECT json_group_array(json_object('decision',i.decision,'revision',i.revision,'start',i.start,'filename',i.filename,'run',i.insight_run))
 FROM insight_sources i WHERE i.case_id=s.case_id AND i.snapshot=s.snapshot) positions
 FROM insight_sessions s LEFT JOIN guide_inputs g ON g.case_id=s.case_id AND g.snapshot=s.snapshot
 AND g.is_current AND g.expected=json_array_length(g.citations)
 WHERE s.case_id=? AND s.session_id=? AND s.actor=?`)
    .bind(...credentials(ctx))
    .first<{
      snapshot: string | null;
      citations: string | null;
      accepted: string | null;
      omitted: number | null;
      positions: string;
    }>();
  if (!row) throw new CareError(404);
  if (expected !== undefined && row.snapshot !== expected)
    throw new CareError(409);
  const positions = new Map(
    (JSON.parse(row.positions) as Position[]).map((p) => [p.decision, p]),
  );
  const sources = guideCitations(row.citations, row.accepted).map((c) => {
    const p = positions.get(c.decision);
    if (!p) throw new CareError(409);
    const run: Run | null = p.run ? JSON.parse(p.run) : null;
    return {
      ...c,
      start: p.start,
      revision: p.revision,
      filename: p.filename,
      run: run?.decision === c.decision ? run : null,
    };
  });
  return { ...row, sources };
}
export type Evidence = Awaited<ReturnType<typeof evidence>>;
export type Source = Evidence["sources"][number];
export function preview({ run, ...source }: Source) {
  return {
    ...source,
    version: run?.version ?? null,
    empty: run?.empty ?? false,
  };
}
export function selected(e: Evidence, ids: string[]) {
  return ids.map((id) => {
    const item = e.sources.find((s) => s.decision === id);
    if (!item || item.start === null) throw new CareError(409);
    return item;
  });
}
export async function recheck(ctx: Patient, e: Evidence) {
  const current = await evidence(ctx, e.snapshot);
  if (
    current.citations !== e.citations ||
    current.accepted !== e.accepted ||
    current.positions !== e.positions
  )
    throw new CareError(409);
}
export const pinned = `${access} AND s.snapshot IS ? AND EXISTS(
 SELECT 1 FROM guide_inputs g WHERE g.case_id=s.case_id AND g.snapshot=s.snapshot AND g.is_current
 AND g.expected=json_array_length(g.citations) AND g.citations=? AND g.accepted IS ?)`;
export function pin(ctx: Patient, e: Evidence) {
  return [...credentials(ctx), e.snapshot, e.citations, e.accepted];
}
export async function currentSources(
  db: D1Database,
  actor: Actor,
  caseId: string,
  snapshot: string,
) {
  const row = await evidence({ db, actor, caseId });
  if (snapshot !== row.snapshot || !row.citations) throw new CareError(404);
  return {
    sources: guideCitations(row.citations, row.accepted).sort((a, b) =>
      b.date.localeCompare(a.date),
    ),
    omitted: row.omitted,
  };
}
type Table =
  | "clinical_lab_readings"
  | "clinical_timeline_events"
  | "clinical_trial_searches"
  | "record_assistant_threads"
  | "record_assistant_messages";
export async function requestIdentity(
  ctx: Patient,
  table: Table,
  data: { key: string },
  scope = "",
) {
  const digest = await commandDigest([scope, data]);
  async function lookup() {
    const row = await ctx.db
      .prepare(
        `SELECT id,digest FROM ${table} WHERE case_id=? AND request_key=? AND EXISTS(${access})`,
      )
      .bind(ctx.caseId, data.key, ...credentials(ctx))
      .first<{ id: string; digest: string }>();
    if (row && row.digest !== digest) throw new CareError(409);
    return row?.id;
  }
  return {
    digest,
    replay: await lookup(),
    async committed() {
      const id = await lookup();
      if (!id) {
        await patient(ctx);
        throw new CareError(409);
      }
      return { id };
    },
  };
}
export async function guarded(stmt: D1PreparedStatement) {
  try {
    await stmt.run();
  } catch (error) {
    if (/stale_case|UNIQUE constraint/.test(String(error)))
      throw new CareError(409);
    throw error;
  }
}
