import { z } from "zod";
import { CareError } from "./care.server";
import {
  access,
  credentials,
  input,
  opaque,
  type Patient,
  patient,
  requestIdentity,
} from "./current-sources.server";
import { eventTypes } from "./insight-types";
import { localInput } from "./local-time";
import { readFindings } from "./record-extract.server";
import type { TimelineItem } from "./timeline";
import { currentEntries } from "./visit";

const milestone = z.strictObject({
  key: opaque,
  type: z.enum(eventTypes),
  date: z.iso.date(),
  title: z.string().trim().min(1).max(180),
  description: z.string().trim().max(1200).default(""),
});
export async function createManualTimelineEvent(ctx: Patient, raw: unknown) {
  await patient(ctx);
  const data = input(milestone, raw);
  const request = await requestIdentity(ctx, "clinical_timeline_events", data);
  if (!request.replay)
    await ctx.db
      .prepare(`INSERT INTO clinical_timeline_events(id,case_id,origin,request_key,digest,date,type,title,description)
 SELECT ?,?,'manual',?,?,?,?,?,? WHERE EXISTS(${access}) ON CONFLICT(case_id,request_key) DO NOTHING`)
      .bind(
        crypto.randomUUID(),
        ctx.caseId,
        data.key,
        request.digest,
        data.date,
        data.type,
        data.title,
        data.description,
        ...credentials(ctx),
      )
      .run();
  return request.committed();
}
export async function deleteManualTimelineEvent(ctx: Patient, id: string) {
  const row = await ctx.db
    .prepare(
      `UPDATE clinical_timeline_events SET removed_at=coalesce(removed_at,unixepoch()) WHERE case_id=? AND id=? AND origin='manual' AND EXISTS(${access}) RETURNING id`,
    )
    .bind(ctx.caseId, id, ...credentials(ctx))
    .first<{ id: string }>();
  if (!row) throw new CareError(404);
  return row;
}
export async function readCaseTimeline(
  ctx: Patient,
  plan: Parameters<typeof currentEntries>[0],
  now: number,
) {
  await patient(ctx);
  const root = `/cases/${ctx.caseId}`;
  const rows = (
    await ctx.db
      .prepare(
        `SELECT 'manual-'||id id,date,title,type,description,origin FROM clinical_timeline_events WHERE case_id=? AND origin='manual' AND removed_at IS NULL AND EXISTS(${access})`,
      )
      .bind(ctx.caseId, ...credentials(ctx))
      .all<TimelineItem>()
  ).results;
  for (const { id, entry } of currentEntries(plan)) {
    if (
      entry.kind !== "context" &&
      entry.kind !== "visit" &&
      entry.kind !== "dose"
    )
      continue;
    const local =
      entry.kind === "context" ? entry.date : localInput(entry.at, entry.zone);
    rows.push({
      id: `plan-${id}`,
      origin: "plan",
      type:
        entry.kind === "context"
          ? "treatment"
          : entry.kind === "dose"
            ? "medication"
            : "consultation",
      date: local.slice(0, 10),
      title: entry.text,
      description:
        entry.kind === "context"
          ? entry.intent
          : [
              local.slice(11),
              entry.zone,
              entry.kind === "dose" ? `${entry.quantity} ${entry.unit}` : "",
            ]
              .join(" ")
              .trim(),
      scheduled: entry.kind === "visit" && Date.parse(entry.at) > now,
      link: `${root}/plan#entry-${id}`,
    });
  }
  const { sources } = await readFindings(ctx, "timeline");
  for (const s of sources) {
    const link = `${root}/records#decision-${s.decision}`;
    rows.push({
      id: `record-${s.decision}`,
      type: "record",
      origin: "record",
      title: s.filename ?? "",
      description: s.quote,
      date: s.date,
      dateKind: s.dateKind,
      automatic: s.automatic,
      link,
    });
    for (const event of s.events)
      rows.push({
        id: `event-${event.id}`,
        type: event.type,
        origin: "gemini",
        title: event.quote,
        description: event.description,
        date: event.date,
        report: s.date,
        dateKind: s.dateKind,
        link,
      });
  }
  return rows.sort(
    (a, b) =>
      (b.date ?? "").localeCompare(a.date ?? "") || a.id.localeCompare(b.id),
  );
}
