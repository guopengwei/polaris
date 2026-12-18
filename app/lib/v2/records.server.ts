import {
  type Actor,
  CareError,
  mutate,
  requireCaseCapability,
} from "./care.server";
import { patientBrief } from "./commands";
import { putCaseObject } from "./erasure.server";
import { type EvidenceManifest, fixtureRows, sourceDates } from "./evidence";
import { selectRecordDate } from "./record-dates.server";
import type { PhotoIndex } from "./record-library";
import { cleanName } from "./record-names.server";
import { checkPhoto } from "./record-photo.server";

async function recordsAccess(db: D1Database, actor: Actor, caseId: string) {
  const access = await requireCaseCapability(
    db,
    actor,
    caseId,
    "document.write",
  );
  if (
    await db
      .prepare("SELECT 1 FROM case_lifecycle WHERE case_id=? AND archived=1")
      .bind(caseId)
      .first()
  )
    throw new CareError(409);
  return access;
}
export async function hash(bytes: ArrayBuffer) {
  return Array.from(
    new Uint8Array(await crypto.subtle.digest("SHA-256", bytes)),
    (b) => b.toString(16).padStart(2, "0"),
  ).join("");
}
export async function storeOutput(
  db: D1Database,
  storage: R2Bucket,
  caseId: string,
  folder: string,
  name: "extraction" | "payload.json",
  payload: unknown,
) {
  const bytes = new TextEncoder().encode(JSON.stringify(payload));
  const digest = await hash(bytes.buffer);
  const key = `cases/${caseId}/${folder}/${digest}/${name}`;
  await putCaseObject(db, storage, caseId, key, bytes);
  return { key, digest };
}
export async function acceptUpload(
  db: D1Database,
  storage: R2Bucket,
  actor: Actor,
  caseId: string,
  key: string,
  file: File,
) {
  const access = await recordsAccess(db, actor, caseId);
  const source = await storeOriginal(db, storage, caseId, key, file);
  return mutate(db, actor, caseId, key, {
    kind: "upload",
    authority: access.grant,
    ...source,
  });
}
export class RecordFormatError extends CareError {
  constructor(readonly code: "dimensions" | "image" | "pdf" | "text" | "type") {
    super(400);
  }
}
export async function storeOriginal(
  db: D1Database,
  storage: R2Bucket,
  caseId: string,
  key: string,
  file: File,
) {
  if (
    !/^[a-zA-Z0-9_-]{1,80}$/.test(key) ||
    !(file instanceof File) ||
    !file.size ||
    file.size > 5 * 1024 * 1024
  )
    throw new CareError(400);
  const bytes = await file.arrayBuffer();
  const mime = file.type;
  const valid =
    mime === "image/png" || mime === "image/jpeg"
      ? checkPhoto(mime, bytes)
      : mime === "application/pdf"
        ? new TextDecoder().decode(bytes.slice(0, 8)).startsWith("%PDF-")
        : mime === "text/plain" &&
          file.size <= 16000 &&
          !new Uint8Array(bytes).includes(0);
  if (valid === "dimensions") throw new RecordFormatError("dimensions");
  if (!valid)
    throw new RecordFormatError(
      mime === "image/jpeg" || mime === "image/png"
        ? "image"
        : mime === "application/pdf"
          ? "pdf"
          : mime === "text/plain"
            ? "text"
            : "type",
    );
  const digest = await hash(bytes);
  const objectKey = `cases/${caseId}/documents/${key}/${digest}/original`;
  await putCaseObject(db, storage, caseId, objectKey, new Uint8Array(bytes));
  return {
    objectKey,
    digest,
    mime,
    filename: cleanName(file.name),
    byteSize: file.size,
  };
}
type Source = {
  case_id: string;
  id: string;
  digest: string;
  mime: string;
  object_key: string;
  revision: number;
  status: string;
};
export async function verifiedBytes(
  storage: R2Bucket,
  source: Pick<Source, "object_key" | "digest">,
) {
  const object = await storage.get(source.object_key);
  if (!object) throw new CareError(503);
  const bytes = await object.arrayBuffer();
  if ((await hash(bytes)) !== source.digest) throw new CareError(503);
  return bytes;
}
export async function failIngestion(db: D1Database, id: string) {
  await db
    .prepare(`UPDATE care_documents SET status='failed',revision=1 WHERE id=? AND id IN (SELECT id FROM document_work WHERE deadline>unixepoch())
 AND NOT EXISTS(SELECT 1 FROM case_lifecycle WHERE case_id=care_documents.case_id AND archived=1)`)
    .bind(id)
    .run();
}
export async function completeIngestion(
  db: D1Database,
  storage: R2Bucket,
  id: string,
) {
  const source = await db
    .prepare(
      `SELECT d.* FROM care_documents d JOIN care_events e ON e.id=d.id AND e.case_id=d.case_id
 WHERE d.id=? AND d.status='pending' AND d.revision=0 AND e.recorded+900>unixepoch()
 AND NOT EXISTS(SELECT 1 FROM case_lifecycle WHERE case_id=d.case_id AND archived=1)`,
    )
    .bind(id)
    .first<Source>();
  if (!source) return;
  const bytes = await verifiedBytes(storage, source);
  let text: string | null = null;
  if (source.mime === "text/plain") text = new TextDecoder().decode(bytes);
  if (
    source.mime === "application/pdf" &&
    bytes.byteLength <= 4 * 1024 * 1024
  ) {
    const { extractPdf } = await import("@workers/workflows/native");
    text = await extractPdf(bytes);
  }
  const extraction = text
    ? await storeOutput(
        db,
        storage,
        source.case_id,
        `documents/${id}/${source.digest}`,
        "extraction",
        {
          document: id,
          digest: source.digest,
          revision: 1,
          text,
          rows: fixtureRows(text),
        },
      )
    : null;
  await db
    .prepare(`UPDATE care_documents SET extracted=?,extraction_key=?,extraction_digest=?,status=?,revision=1 WHERE id=? AND status='pending' AND revision=0 AND digest=?
 AND EXISTS(SELECT 1 FROM care_events WHERE id=care_documents.id AND recorded+900>unixepoch())
 AND NOT EXISTS(SELECT 1 FROM case_lifecycle WHERE case_id=care_documents.case_id AND archived=1)`)
    .bind(
      text,
      extraction?.key ?? null,
      extraction?.digest ?? null,
      text ? "review" : "original",
      id,
      source.digest,
    )
    .run();
}
export async function downloadOriginal(
  db: D1Database,
  storage: R2Bucket,
  actor: Actor,
  caseId: string,
  id: string,
  mode: "download" | "preview" = "download",
) {
  const { grant } = await recordsAccess(db, actor, caseId);
  async function read() {
    const source = await db
      .prepare(`SELECT d.* FROM care_documents d JOIN verified_case_sessions a ON a.case_id=d.case_id
   WHERE d.case_id=? AND d.id=? AND a.session_id=? AND a.actor=? AND a.grant_id IS ?
   AND NOT EXISTS(SELECT 1 FROM case_lifecycle WHERE case_id=d.case_id AND archived=1)
   AND (a.scope='patient' OR EXISTS(SELECT 1 FROM current_delegations WHERE grant_id=a.grant_id AND target=d.id AND kind='assignReview'))`)
      .bind(caseId, id, actor.session, actor.id, grant)
      .first<Source>();
    if (!source) throw new CareError(404);
    return source;
  }
  const source = await read();
  if (
    mode === "preview" &&
    source.mime !== "image/png" &&
    source.mime !== "image/jpeg"
  )
    throw new CareError(404);
  const bytes = await verifiedBytes(storage, source);
  if (mode === "preview" && checkPhoto(source.mime, bytes) !== true)
    throw new CareError(422);
  if ((await read()).revision !== source.revision) throw new CareError(409);
  return new Response(bytes, {
    headers: {
      "Content-Type": source.mime,
      "Cache-Control": "private, no-store",
      "Content-Disposition": "attachment",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
// The private visit preview needs dates and decision anchors only.
// The Records loader rechecks access on navigation.
export async function visitSources(
  db: D1Database,
  actor: Actor,
  caseId: string,
) {
  return (
    await db
      .prepare(`SELECT r.id decision,r.report_date date
 FROM verified_case_sessions a JOIN care_documents d ON d.case_id=a.case_id
 JOIN record_decisions r ON r.document=d.id AND r.case_id=d.case_id AND r.revision=d.revision
 WHERE a.case_id=? AND a.actor=? AND a.session_id=? AND a.scope='patient' AND d.status='accepted'
 AND NOT EXISTS(SELECT 1 FROM case_lifecycle l WHERE l.case_id=d.case_id AND l.archived=1)
 AND NOT EXISTS(SELECT 1 FROM case_erasure x WHERE x.case_id=d.case_id)
 ORDER BY r.report_date DESC,r.rowid DESC LIMIT 5`)
      .bind(caseId, actor.id, actor.session)
      .all<{ decision: string; date: string }>()
  ).results;
}
// A grant can outlive individual decisions and free retries. Compare only
// references, including the exact revision even if the record is reassigned.
export async function verifyDelegations(
  db: D1Database,
  actor: Actor,
  caseId: string,
  grant: string,
  documents: readonly { id: string; revision: number }[] = [],
  recoveries: readonly { id: string }[] = [],
) {
  const items = [
    ...documents.map(({ id, revision }) => ["assignReview", id, revision]),
    ...recoveries.map(({ id }) => ["assignRecovery", id, 0]),
  ];
  const valid = await db
    .prepare(`SELECT 1 FROM verified_case_sessions a
 WHERE a.case_id=? AND a.actor=? AND a.session_id=? AND a.grant_id=? AND a.scope='manage'
 AND NOT EXISTS(SELECT 1 FROM case_lifecycle WHERE case_id=a.case_id AND archived=1)
 AND NOT EXISTS(SELECT 1 FROM active_stewards WHERE grant_id=a.grant_id)
 AND NOT EXISTS(
   SELECT value->>0,value->>1,value->>2 FROM json_each(?) EXCEPT
   SELECT kind,target,revision FROM current_delegations
   WHERE case_id=a.case_id AND grant_id=a.grant_id AND actor=a.actor)`)
    .bind(caseId, actor.id, actor.session, grant, JSON.stringify(items))
    .first();
  if (!valid) throw new CareError(404);
}

export async function readRecords(
  db: D1Database,
  actor: Actor,
  caseId: string,
) {
  const { grant, patient } = await recordsAccess(db, actor, caseId);
  const rows = await db
    .prepare(`SELECT d.id,d.status,d.mime,upload.recorded uploaded,
 iif(? IS NULL,d.filename,NULL) filename,d.byte_size byteSize,d.photo_index photoIndex,
 (d.ocr_token IS NOT NULL AND d.ocr_started>unixepoch()-180) reading,d.revision,d.extracted,r.report_date AS date,r.details->>'dateStart' dateStart,r.details->>'start' quoteStart,r.details->>'locator' locator,r.quote,r.id decision,h.id IS NOT NULL helper,e.kind IS 'automatic' automatic,iif(? IS NULL AND e.kind<>'automatic',u.name,NULL) reviewer,
 iif(? IS NULL,(SELECT group_concat(m.name,', ') FROM current_delegations a JOIN user m ON m.id=a.actor WHERE a.target=d.id),NULL) assigned FROM care_documents d
 JOIN care_events upload ON upload.id=d.id AND upload.case_id=d.case_id
 LEFT JOIN record_decisions r ON r.document=d.id AND r.revision=d.revision
 LEFT JOIN care_events e ON e.id=r.id LEFT JOIN user u ON e.actor=u.id LEFT JOIN helper_events h ON h.id=r.id
 WHERE d.case_id=? AND (? IS NULL OR EXISTS(SELECT 1 FROM current_delegations WHERE grant_id=? AND target=d.id AND kind='assignReview')) ORDER BY d.rowid DESC`)
    .bind(grant, grant, grant, caseId, grant, grant)
    .all<{
      uploaded: number;
      filename: string | null;
      byteSize: number | null;
      photoIndex: string | null;
      reading: number;
      automatic: number;
      reviewer: string | null;
      helper: number;
      assigned: string | null;
      id: string;
      status: string;
      mime: string;
      revision: number;
      extracted: string | null;
      date: string | null;
      dateStart: number | null;
      quoteStart: number | null;
      locator: string | null;
      quote: string | null;
      decision: string | null;
    }>();
  const history = grant
    ? []
    : (
        await db
          .prepare(`SELECT r.id,r.document,r.revision,r.report_date AS date,r.details->>'dateStart' dateStart,r.details->>'start' quoteStart,r.details->>'originalDate' originalDate,r.quote,u.name author,e.kind,e.recorded
 FROM record_decisions r JOIN care_events e ON e.id=r.id JOIN user u ON u.id=e.actor
 WHERE r.case_id=? ORDER BY r.rowid DESC`)
          .bind(caseId)
          .all<{
            id: string;
            document: string;
            revision: number;
            date: string | null;
            dateStart: number | null;
            quoteStart: number | null;
            originalDate: string | null;
            quote: string | null;
            author: string;
            kind: string;
            recorded: number;
          }>()
      ).results;
  // These are replies already delivered to the patient. A grant ending
  // cuts off the physician's access, but leaves the patient's history intact.
  // Order by the reply event, since shares and replies may arrive in
  // opposite orders in the same second.
  const replies = grant
    ? []
    : (
        await db
          .prepare(`SELECT a.decision,e.id,e.recorded,u.name author,a.reply text
 FROM source_assignments a
 JOIN verified_case_sessions p ON p.case_id=a.case_id AND p.scope='patient'
 JOIN care_grants g ON g.case_id=a.case_id AND g.id=a.grant_id AND g.scope='physician'
 JOIN care_events e ON e.id=a.attested AND e.case_id=a.case_id AND e.actor=g.member AND e.kind='attest'
 JOIN user u ON u.id=e.actor
 WHERE a.case_id=? AND p.session_id=? AND p.actor=? AND a.reply IS NOT NULL ORDER BY e.rowid DESC`)
          .bind(caseId, actor.session, actor.id)
          .all<{
            decision: string;
            id: string;
            recorded: number;
            author: string;
            text: string;
          }>()
      ).results;
  const byDecision = new Map<string, typeof replies>();
  for (const reply of replies) {
    const items = byDecision.get(reply.decision);
    if (items) items.push(reply);
    else byDecision.set(reply.decision, [reply]);
  }
  const conditions = grant
    ? []
    : (
        await db
          .prepare(`SELECT q.id,q.prior,q.provenance,q.label,q.source,e.recorded,r.report_date date,r.revision
 FROM condition_decisions q JOIN care_events e ON e.id=q.id
 JOIN verified_case_sessions a ON a.case_id=q.case_id AND a.scope='patient'
 LEFT JOIN record_decisions r ON r.id=q.source AND r.case_id=q.case_id
 WHERE q.case_id=? AND a.session_id=? AND a.actor=? ORDER BY q.rowid DESC`)
          .bind(caseId, actor.session, actor.id)
          .all<{
            id: string;
            prior: string | null;
            provenance: "record" | "personal" | "unknown";
            label: string | null;
            source: string | null;
            recorded: number;
            date: string | null;
            revision: number | null;
          }>()
      ).results;
  const head = grant
    ? null
    : await db
        .prepare(
          "SELECT id,revision,sources,manifest FROM patient_snapshots WHERE case_id=? ORDER BY revision DESC LIMIT 1",
        )
        .bind(caseId)
        .first<{
          id: string;
          revision: number;
          sources: string;
          manifest: string | null;
        }>();
  // A patient can replace a stopped share only from the last receipt for
  // this exact source, grant and credential. Helpers receive no audience data.
  const shares = grant
    ? []
    : (
        await db
          .prepare(`SELECT a.id,a.decision,a.grant_id recipient,a.credential,a.stopped,
 CASE WHEN a.stopped IS NULL THEN a.brief END brief FROM source_assignments a
 JOIN assigned_physicians p ON p.grant_id=a.grant_id AND p.credential=a.credential
 WHERE a.case_id=? AND a.rowid=(SELECT max(b.rowid) FROM source_assignments b
 WHERE b.decision=a.decision AND b.grant_id=a.grant_id AND b.credential=a.credential)`)
          .bind(caseId)
          .all<{
            id: string;
            decision: string;
            recipient: string;
            credential: string;
            stopped: string | null;
            brief: string | null;
          }>()
      ).results;
  const links = grant
    ? []
    : (
        await db
          .prepare(
            "SELECT id,expires FROM upload_links WHERE case_id=? AND expires>unixepoch() AND revoked IS NULL AND document IS NULL AND attempts<3 ORDER BY expires",
          )
          .bind(caseId)
          .all<{ id: string; expires: number }>()
      ).results;
  if (grant) await verifyDelegations(db, actor, caseId, grant, rows.results);
  else if ((await recordsAccess(db, actor, caseId)).grant !== grant)
    throw new CareError(404);
  return {
    patient,
    delegated: grant !== null,
    conditions,
    links,
    documents: rows.results.map(({ photoIndex, ...row }) => {
      const index: PhotoIndex | null = photoIndex
        ? JSON.parse(photoIndex)
        : null;
      const text = row.extracted ?? "";
      const dates = sourceDates(text);
      const selected = selectRecordDate(text, dates, index?.reportDate);
      return {
        ...row,
        index,
        shares: shares
          .filter((s) => s.decision === row.decision)
          .map((s) => ({
            ...s,
            brief: s.brief ? patientBrief.parse(JSON.parse(s.brief)) : null,
          })),
        history: history
          .filter((h) => h.document === row.id)
          .map((h) => ({
            ...h,
            replies: byDecision.get(h.id) ?? [],
          })),
        rows: row.extracted ? fixtureRows(row.extracted) : [],
        dates,
        suggested: selected?.token.iso,
        suggestedStart: selected?.token.start,
        dateKind: selected?.kind,
      };
    }),
    snapshot: head
      ? {
          ...head,
          manifest: head.manifest
            ? (JSON.parse(head.manifest) as EvidenceManifest)
            : null,
          sources: JSON.parse(head.sources) as string[],
        }
      : null,
  };
}
