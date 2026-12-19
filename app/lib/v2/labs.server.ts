import { z } from "zod";
import { classifyLabResult } from "../clinical/lab-results";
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
import type { Lab } from "./lab-series";
import { readFindings } from "./record-extract.server";

const base = {
  key: opaque,
  name: z.string().trim().min(1).max(120),
  panel: z.string().trim().min(1).max(120).optional(),
  date: z.iso.date(),
};
const manual = z.discriminatedUnion("kind", [
  z.strictObject({
    ...base,
    kind: z.literal("numeric"),
    token: z
      .string()
      .trim()
      .max(64)
      .regex(/^[+-]?\d+(?:\.\d+)?$/)
      .refine((n) => Number.isFinite(Number(n))),
    unit: z.string().trim().min(1).max(60),
    low: z.number().optional(),
    high: z.number().optional(),
  }),
  z.strictObject({
    ...base,
    kind: z.literal("qualitative"),
    token: z
      .string()
      .trim()
      .min(1)
      .max(240)
      .refine((v) => !Number.isFinite(Number(v))),
  }),
]);
export async function createManualLab(ctx: Patient, raw: unknown) {
  await patient(ctx);
  const data = input(manual, raw);
  const n = data.kind === "numeric" ? data : null;
  if (n?.low !== undefined && n.high !== undefined && n.low > n.high)
    throw new CareError(400);
  const normalized = classifyLabResult({
    name: data.name,
    resultType: data.kind,
    unit: n?.unit,
  }).name;
  if (!normalized) throw new CareError(400);
  const request = await requestIdentity(ctx, "clinical_lab_readings", data);
  if (!request.replay)
    await ctx.db
      .prepare(`INSERT INTO clinical_lab_readings(id,case_id,origin,request_key,digest,name,normalized,panel,date,kind,token,value,unit,low,high)
 SELECT ?,?,'manual',?,?,?,?,?,?,?,?,?,?,?,? WHERE EXISTS(${access}) ON CONFLICT(case_id,request_key) DO NOTHING`)
      .bind(
        crypto.randomUUID(),
        ctx.caseId,
        data.key,
        request.digest,
        data.name,
        normalized,
        data.panel ?? null,
        data.date,
        data.kind,
        data.token,
        n ? Number(n.token) : null,
        n?.unit ?? null,
        n?.low ?? null,
        n?.high ?? null,
        ...credentials(ctx),
      )
      .run();
  return request.committed();
}
export async function deleteManualLab(ctx: Patient, id: string) {
  const row = await ctx.db
    .prepare(
      `UPDATE clinical_lab_readings SET removed_at=coalesce(removed_at,unixepoch()) WHERE case_id=? AND id=? AND origin='manual' AND EXISTS(${access}) RETURNING id`,
    )
    .bind(ctx.caseId, id, ...credentials(ctx))
    .first<{ id: string }>();
  if (!row) throw new CareError(404);
  return row;
}
export async function readCaseLabs(ctx: Patient): Promise<Lab[]> {
  await patient(ctx);
  const manual = (
    await ctx.db
      .prepare(
        `SELECT id,origin,name,normalized,panel,date,kind,token,value,unit,low,high,flag,comparator FROM clinical_lab_readings WHERE case_id=? AND origin='manual' AND removed_at IS NULL AND EXISTS(${access})`,
      )
      .bind(ctx.caseId, ...credentials(ctx))
      .all<Lab>()
  ).results;
  const { sources } = await readFindings(ctx, "labs");
  return [
    ...manual,
    ...sources.flatMap((s) =>
      s.labs.map((r) => ({
        ...r,
        panel: null,
        decision: s.decision,
        report: s.date,
        automatic: s.automatic,
        dateKind: s.dateKind,
      })),
    ),
  ];
}
