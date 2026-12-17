import { getR2Binding } from "@workers/shared/bindings";
import { and, eq, sql } from "drizzle-orm";
import { sha256Hex } from "~/lib/crypto/hash";
import { db } from "~/lib/database/db.server";
import {
  documentInsights,
  documents,
  patientContextSnapshots,
} from "~/lib/database/schema";
import { parsePatientSnapshotMetadata } from "~/lib/documents/metadata-contracts";
import type { TumorBoardSources } from "./molecular-tumor-board.server";

/** Resolve only the immutable insight revisions admitted by this snapshot. */
export async function loadSnapshotTumorBoardInputs(
  patientId: string,
  snapshot: { snapshotId: string; snapshotHash?: string },
) {
  const row = await db.query.patientContextSnapshots.findFirst({
    where: and(
      eq(patientContextSnapshots.id, snapshot.snapshotId),
      eq(patientContextSnapshots.patientId, patientId),
    ),
  });
  if (
    !row ||
    (snapshot.snapshotHash && row.inputHash !== snapshot.snapshotHash)
  )
    throw new Error("MTB_SNAPSHOT_MISMATCH");
  const refs = parsePatientSnapshotMetadata(row.metadata)?.sourceInsights;
  if (!refs) throw new Error("MTB_SNAPSHOT_SOURCES_UNAVAILABLE");
  if (refs.length === 0) return { candidateDocs: [], insights: new Map() };
  // The manifest lists accepted narrative revisions first. Historical
  // fact provenance may repeat a document but cannot replace that revision.
  const allowed = new Map<string, (typeof refs)[number]>();
  for (const ref of refs) {
    if (!allowed.has(ref.documentId)) allowed.set(ref.documentId, ref);
  }
  const documentIds = JSON.stringify([...allowed.keys()]);
  const insightIds = JSON.stringify([
    ...new Set([...allowed.values()].map((ref) => ref.documentInsightId)),
  ]);
  const [candidateDocs, rows] = await Promise.all([
    db.query.documents.findMany({
      where: and(
        eq(documents.patientId, patientId),
        eq(documents.status, "ready"),
        sql`${documents.id} IN (SELECT value FROM json_each(${documentIds}))`,
      ),
    }),
    db
      .select({
        documentId: documentInsights.documentId,
        documentInsightId: documentInsights.jobId,
        extractedText: documentInsights.extractedText,
        markdown: documentInsights.markdown,
        extractedTextStorageKey: documentInsights.extractedTextStorageKey,
        markdownStorageKey: documentInsights.markdownStorageKey,
        updatedAt: documentInsights.updatedAt,
      })
      .from(documentInsights)
      .where(
        and(
          eq(documentInsights.patientId, patientId),
          sql`${documentInsights.jobId} IN (SELECT value FROM json_each(${insightIds}))`,
        ),
      ),
  ]);
  const insights = new Map(
    rows
      .filter((insight) => {
        const ref = allowed.get(insight.documentId);
        return (
          ref?.documentInsightId === insight.documentInsightId &&
          ref.sourceJobId === insight.documentInsightId
        );
      })
      .map((insight) => [insight.documentId, insight]),
  );
  return { candidateDocs, insights };
}

export async function writeTumorBoardSourcePackage(
  env: Env,
  input: {
    patientId: string;
    inputHash: string;
    sources: TumorBoardSources;
    snapshotId?: string;
    snapshotHash?: string;
  },
) {
  for (const source of [
    input.sources.pathologyReport,
    input.sources.genomicsReport,
  ]) {
    if (
      !source?.documentInsightId ||
      !source.sourceJobId ||
      !source.extractedText.trim()
    )
      throw new Error("MTB_SOURCE_UNAVAILABLE");
  }
  const text = JSON.stringify({
    patientId: input.patientId,
    inputHash: input.inputHash,
    snapshotId: input.snapshotId,
    snapshotHash: input.snapshotHash,
    ...input.sources,
  });
  const digest = await sha256Hex(text);
  const sourcePackage = {
    key: `molecular-tumor-board/sources/${input.patientId}/${digest}.json`,
    digest,
    inputHash: input.inputHash,
  };
  await getR2Binding(env).put(sourcePackage.key, text);
  return sourcePackage;
}

export async function deriveTumorBoardInputHash(input: {
  pathologyText: string;
  genomicsText: string;
  agent: string;
  language: string;
  promptVersion: number;
  schemaVersion: number;
  googleSearch: boolean;
  sourceIdentity?: unknown;
}): Promise<string> {
  const combined = JSON.stringify({
    evidenceContract: "immutable-source-exact-evidence-v5",
    sourceIdentity: input.sourceIdentity ?? null,
    pathology: input.pathologyText,
    genomics: input.genomicsText,
    agent: input.agent,
    language: input.language,
    version: input.promptVersion,
    schemaVersion: input.schemaVersion,
    // Research and record-only outputs have separate cache identities.
    searchTool: input.googleSearch ? "google_search" : undefined,
  });
  return sha256Hex(combined);
}
