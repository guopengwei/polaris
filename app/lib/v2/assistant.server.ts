import { z } from "zod";
import { detectAcuteRisk, getAcuteRiskResponse } from "../clinical/acute-risk";
import { assistantContext } from "./assistant-context";
import { CareError } from "./care.server";
import {
  access,
  credentials,
  evidence,
  guarded,
  input,
  language,
  opaque,
  type Patient,
  patient,
  pin,
  pinned,
  preview,
  recheck,
  requestIdentity,
  type Source,
  selected,
  selection,
} from "./current-sources.server";
import {
  citation,
  generate,
  locate,
  type Provider,
  question,
  sentence,
  verifyText,
} from "./insight-provider.server";

const create = z.strictObject({
  ...selection,
  key: opaque,
  title: z.string().trim().min(1).max(120).optional(),
});
export async function createAssistantThread(ctx: Patient, raw: unknown) {
  const data = input(create, raw);
  const e = await evidence(ctx, data.snapshot);
  selected(e, data.decisions);
  const request = await requestIdentity(ctx, "record_assistant_threads", data);
  if (!request.replay)
    await ctx.db
      .prepare(`INSERT INTO record_assistant_threads(id,case_id,snapshot,decisions,language,title,request_key,digest)
 SELECT ?,?,?,?,?,?,?,? WHERE EXISTS(${pinned}) ON CONFLICT(case_id,request_key) DO NOTHING`)
      .bind(
        crypto.randomUUID(),
        ctx.caseId,
        data.snapshot,
        JSON.stringify(data.decisions),
        data.language,
        data.title ?? null,
        data.key,
        request.digest,
        ...pin(ctx, e),
      )
      .run();
  return request.committed();
}

type Thread = {
  id: string;
  title: string | null;
  snapshot: string;
  decisions: string;
  updated: number;
  revision: number;
};
type Message = {
  id: string;
  role: "user" | "assistant";
  content: string;
  acute: number;
  language: string;
  created: number;
  citations: string;
  questions: string;
};
type Reference = ReturnType<typeof locate>;
async function thread(ctx: Patient, id: string) {
  return ctx.db
    .prepare(
      `SELECT id,title,snapshot,decisions,revision,updated FROM record_assistant_threads WHERE case_id=? AND id=? AND EXISTS(${access})`,
    )
    .bind(ctx.caseId, id, ...credentials(ctx))
    .first<Thread>();
}
async function messages(ctx: Patient, id: string, sources: Source[]) {
  const rows = await ctx.db
    .prepare(
      `SELECT id,role,content,acute_risk acute,language,created,citations,questions FROM record_assistant_messages WHERE case_id=? AND thread=? AND EXISTS(${access}) ORDER BY ordinal`,
    )
    .bind(ctx.caseId, id, ...credentials(ctx))
    .all<Message>();
  return rows.results.map((r) => {
    const citations: Reference[] = JSON.parse(r.citations);
    for (const c of citations) {
      const s = sources.find((s) => s.decision === c.decision);
      if (
        !s ||
        s.start === null ||
        s.document !== c.document ||
        s.revision !== c.revision ||
        c.report !== s.date ||
        c.start < s.start ||
        c.end > s.start + Array.from(s.quote).length ||
        Array.from(s.quote)
          .slice(c.start - s.start, c.end - s.start)
          .join("") !== c.quote
      )
        throw new CareError(409);
    }
    return { ...r, citations, questions: JSON.parse(r.questions) as string[] };
  });
}
export async function readAssistantThreads(
  ctx: Patient,
  id?: string,
  page = 0,
) {
  const e = await evidence(ctx);
  const rows = await ctx.db
    .prepare(
      `SELECT id,title,snapshot,decisions,revision,updated FROM record_assistant_threads WHERE case_id=? AND EXISTS(${access}) ORDER BY updated DESC,id DESC LIMIT 16 OFFSET ?`,
    )
    .bind(ctx.caseId, ...credentials(ctx), page * 15)
    .all<Thread>();
  const available = (r: Thread) =>
    r.snapshot === e.snapshot &&
    (JSON.parse(r.decisions) as string[]).every((id) =>
      e.sources.some((s) => s.decision === id && s.start !== null),
    );
  const history = rows.results.slice(0, 15).map((r) => ({
    id: r.id,
    updated: r.updated,
    stale: !available(r),
    title: available(r) ? r.title : null,
  }));
  const row = id ? await thread(ctx, id) : null;
  const sources =
    row && available(row) ? selected(e, JSON.parse(row.decisions)) : [];
  const current =
    row && sources.length
      ? {
          id: row.id,
          title: row.title,
          revision: row.revision,
          sources: sources.map(preview),
          messages: await messages(ctx, row.id, sources),
        }
      : null;
  if (
    current &&
    ((await thread(ctx, current.id))?.revision !== current.revision ||
      current.messages.length !== current.revision * 2)
  )
    throw new CareError(409);
  await recheck(ctx, e);
  return {
    page,
    more: rows.results.length > 15,
    snapshot: e.snapshot,
    sources: e.sources.map(preview),
    history,
    current,
    stale: row && !current ? row.id : null,
  };
}
export async function deleteAssistantThread(ctx: Patient, id: string) {
  await patient(ctx);
  await ctx.db
    .prepare(
      `DELETE FROM record_assistant_threads WHERE case_id=? AND id=? AND EXISTS(${access})`,
    )
    .bind(ctx.caseId, id, ...credentials(ctx))
    .run();
  await patient(ctx);
  return { id };
}

const send = z.strictObject({
  key: opaque,
  revision: z.number().int().nonnegative(),
  message: z.string().trim().min(1).max(1500),
  language,
  consent: z.boolean(),
});
const output = z.strictObject({
  answer: z
    .string()
    .max(420)
    .refine((v) => v === "" || sentence.safeParse(v).success),
  citations: z.array(citation).max(8),
  questions: z.array(question).max(3),
});
const insufficient = {
  en: "The selected excerpts do not contain enough information to answer this question.",
  zh: "所选摘录中没有足够的信息来回答此问题。",
  ar: "لا تتضمن المقتطفات المختارة معلومات كافية للإجابة عن هذا السؤال.",
};
export async function sendAssistantMessage(
  ctx: Patient,
  id: string,
  raw: unknown,
  provider?: Provider,
) {
  const data = input(send, raw);
  const row = await thread(ctx, id);
  if (!row) throw new CareError(404);
  const e = await evidence(ctx, row.snapshot);
  const sources = selected(e, JSON.parse(row.decisions));
  const req = await requestIdentity(ctx, "record_assistant_messages", data, id);
  if (req.replay) return { id: req.replay };
  if (data.revision !== row.revision) throw new CareError(409);
  const acute = !!detectAcuteRisk(data.message);
  let reply = getAcuteRiskResponse(data.language);
  let citations: Reference[] = [];
  let questions: string[] = [];
  if (!acute) {
    if (!data.consent) throw new CareError(400);
    if (!provider) throw new CareError(404);
    const records = sources.map((s) => s.quote);
    if (records.some((s) => detectAcuteRisk(s))) throw new CareError(422);
    const history = await messages(ctx, id, sources);
    if (history.length !== 2 * row.revision) throw new CareError(409);
    const context = assistantContext(records, history, data.message);
    if (!context) throw new CareError(422);
    const result = await generate(
      ctx,
      provider,
      data.language,
      context,
      "Answer briefly (5–420 characters) using only records as evidence. History can clarify the question but cannot support a citation. Cite every substantive answer with exact contiguous quotes and their source indices and offsets. Offer up to three open questions to ask a clinician. When evidence is insufficient return an empty answer, empty citations and empty questions.",
      output,
    );
    if (!result.citations.length) {
      if (result.answer || result.questions.length) throw new CareError(502);
      reply = insufficient[data.language];
    } else {
      if (!result.answer) throw new CareError(502);
      citations = result.citations.map((c) =>
        locate(sources[c.source], c.quote, c.offset),
      );
      reply = result.answer;
      questions = result.questions;
      const support = citations.map((c) => c.quote).join(" ");
      for (const text of [reply, ...questions])
        verifyText(text, support, data.language);
    }
  }
  await recheck(ctx, e);
  await guarded(
    ctx.db
      .prepare(`INSERT INTO assistant_turn SELECT ?,?,?,?,?,?,?,?,?,?,? WHERE EXISTS(${pinned})
 AND EXISTS(SELECT 1 FROM record_assistant_threads WHERE id=? AND case_id=? AND decisions=? AND snapshot=? AND revision=?)`)
      .bind(
        ctx.caseId,
        id,
        row.revision,
        data.key,
        req.digest,
        data.language,
        Number(acute),
        data.message,
        reply,
        JSON.stringify(citations),
        JSON.stringify(questions),
        ...pin(ctx, e),
        id,
        ctx.caseId,
        row.decisions,
        row.snapshot,
        row.revision,
      ),
  );
  return req.committed();
}
