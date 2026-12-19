import { z } from "zod";
import { CareError } from "./care.server";
import { commandDigest } from "./command-digest";
import {
  evidence,
  guarded,
  input,
  language,
  opaque,
  type Patient,
  pin,
  pinned,
  preview,
  recheck,
  type Source,
  selected,
} from "./current-sources.server";
import { sourceDates } from "./evidence";
import {
  generate,
  locate,
  type Provider,
  verifyText,
} from "./insight-provider.server";
import { type EventType, eventTypes } from "./insight-types";
import { parseRecordLabs, printedLab } from "./record-lab-parser";

const extract = z.strictObject({
  key: opaque,
  snapshot: opaque,
  decision: opaque,
  revision: z.number().int().positive(),
  prior: opaque.nullable(),
  language,
  consent: z.literal(true),
});
const line = z.strictObject({
  quote: z.string().min(2).max(520),
  offset: z.number().int().min(0).max(2000),
});
const output = z.strictObject({
  labs: z.array(line).max(24),
  events: z.array(line.extend({ type: z.enum(eventTypes) })).max(12),
});
const eventTerms = {
  diagnosis: /diagnos|诊断|تشخيص/iu,
  surgery: /surgery|resection|ectomy|手术|جراح/iu,
  treatment: /therapy|treatment|radiation|治疗|علاج/iu,
  imaging: /\b(?:CT|MRI|PET|imaging|ultrasound)\b|影像|تصوير/iu,
  pathology: /biopsy|pathology|活检|病理|خزعة/iu,
  consultation: /appointment|visit|consult|就诊|استشار/iu,
  lab: /\blab\b|biomarker|化验|مختبر/iu,
  milestone: /milestone|里程碑|محطة/iu,
};
function fullLine(s: Source, row: z.infer<typeof line>) {
  const span = locate(s, row.quote, row.offset);
  const chars = Array.from(s.quote);
  if (
    /[\r\n]/.test(row.quote) ||
    (row.offset && chars[row.offset - 1] !== "\n") ||
    !/^(?:\r?\n|$)/.test(
      chars.slice(row.offset + Array.from(row.quote).length).join(""),
    )
  )
    throw new CareError(502);
  return { ...span, id: crypto.randomUUID() };
}
export async function extractRecord(
  ctx: Patient,
  document: string,
  raw: unknown,
  provider: Provider,
) {
  const data = input(extract, raw);
  const e = await evidence(ctx, data.snapshot);
  const s = selected(e, [data.decision])[0];
  if (!s || s.document !== document) throw new CareError(404);
  const digest = await commandDigest([document, data]);
  if (s.run?.key === data.key) {
    if (s.run.digest !== digest) throw new CareError(409);
    return { id: s.run.version };
  }
  if (s.revision !== data.revision || (s.run?.version ?? null) !== data.prior)
    throw new CareError(409);
  const answer = await generate(
    ctx,
    provider,
    data.language,
    { records: [s.quote] },
    "Identify lab result lines and clinical event lines. Return each entire original line without line terminators and its offset. Classify only explicit events, including plans or pending findings. Do not rewrite or summarize. Empty arrays are valid.",
    output,
  );
  const parsed = parseRecordLabs(s.quote, s.start ?? 0);
  const labs = answer.labs.map((row) => {
    const span = fullLine(s, row);
    const known = parsed.find(
      (r) => r.start === span.start && r.quote === span.quote,
    );
    if (known) return { ...known, ...span };
    // Also allow labeled narrative rows. Only fields captured together in
    // the source can become a finding. Never use a model-supplied number.
    const match =
      /^([\p{L}][\p{L}\d ()-]{0,100})[,;]\s*(?:result|value|结果|النتيجة)\s*[:=]\s*((?:[<>≤≥]=?\s*)?[+-]?\d+(?:[.,]\d+)?)\s*([a-zμµ%/]+)$/iu.exec(
        row.quote,
      );
    const lab =
      match?.[1] && match[2] ? printedLab(match[1], match[2], match[3]) : null;
    if (!lab) throw new CareError(502);
    return { ...lab, ...span, date: null, flag: null, uncertain: false };
  });
  const events = answer.events.map((row) => {
    const span = fullLine(s, row);
    const dates = sourceDates(row.quote);
    if (!eventTerms[row.type].test(row.quote) || row.quote.length > 180)
      throw new CareError(502);
    verifyText(row.quote, row.quote, data.language);
    const day = dates.length === 1 ? dates[0] : null;
    return {
      ...span,
      type: row.type,
      title: row.quote,
      description: "",
      date: day && row.quote.startsWith(day.original) ? day.iso : null,
    };
  });
  for (const rows of [labs, events])
    if (new Set(rows.map((r) => r.start)).size !== rows.length)
      throw new CareError(502);
  const version = crypto.randomUUID();
  const run = {
    version,
    decision: s.decision,
    digest,
    key: data.key,
    empty: !labs.length && !events.length,
  };
  await recheck(ctx, e);
  await guarded(
    ctx.db
      .prepare(
        `INSERT INTO replace_findings SELECT ?,?,?,?,?,?,?,? WHERE EXISTS(${pinned})`,
      )
      .bind(
        ctx.caseId,
        document,
        s.decision,
        s.revision,
        data.prior,
        JSON.stringify(run),
        JSON.stringify(labs),
        JSON.stringify(events),
        ...pin(ctx, e),
      ),
  );
  const saved = (await evidence(ctx, data.snapshot)).sources.find(
    (r) => r.decision === s.decision,
  )?.run;
  if (saved?.digest !== digest) throw new CareError(409);
  return { id: saved.version };
}
type Parsed = ReturnType<typeof parseRecordLabs>[number];
type Stored = {
  id: string;
  decision: string;
  document: string;
  revision: number;
  version: string;
  quote: string;
  start: number;
  end: number;
  date: string | null;
};
type Event = Stored & { title: string; description: string; type: EventType };
function belongs(s: Source, row: Stored) {
  return (
    s.start !== null &&
    s.decision === row.decision &&
    s.document === row.document &&
    s.revision === row.revision &&
    s.run?.version === row.version &&
    row.start >= s.start &&
    Array.from(s.quote)
      .slice(row.start - s.start, row.end - s.start)
      .join("") === row.quote
  );
}
export async function readFindings(
  ctx: Patient,
  mode: "labs" | "timeline" | "both" = "both",
) {
  const e = await evidence(ctx);
  const ids = JSON.stringify(e.sources.map((s) => s.decision));
  const where =
    "WHERE case_id=? AND decision IN (SELECT value FROM json_each(?))";
  const labs =
    mode === "timeline"
      ? []
      : (
          await ctx.db
            .prepare(
              `SELECT id,decision,document,revision,version,quote,start,end,date,name,normalized,kind,token,unit,value,comparator,low,high,flag,uncertain FROM clinical_lab_readings ${where}`,
            )
            .bind(ctx.caseId, ids)
            .all<Stored & Parsed>()
        ).results;
  const events =
    mode === "labs"
      ? []
      : (
          await ctx.db
            .prepare(
              "SELECT id,decision,document,revision,version,quote,start,end,date,title,description,type FROM clinical_timeline_events " +
                where,
            )
            .bind(ctx.caseId, ids)
            .all<Event>()
        ).results;
  const sources = e.sources.map((s) => {
    const parsed =
      s.start === null || mode === "timeline"
        ? []
        : parseRecordLabs(s.quote, s.start);
    const rows = parsed.map((r) => ({
      ...r,
      id: `${s.decision}-${r.start}`,
      origin: "automatic" as const,
    }));
    const extra = labs
      .filter(
        (r) =>
          belongs(s, r) &&
          !parsed.some(
            (p) =>
              p.start === r.start &&
              p.end === r.end &&
              p.normalized === r.normalized &&
              p.token === r.token &&
              p.unit === r.unit,
          ),
      )
      .map((r) => ({
        ...r,
        uncertain: !!r.uncertain,
        origin: "gemini" as const,
      }));
    return {
      ...preview(s),
      labs: [...rows, ...extra],
      events: events.filter((r) => belongs(s, r)),
    };
  });
  await recheck(ctx, e);
  return { snapshot: e.snapshot, sources };
}
