import { and, eq, inArray, sql } from "drizzle-orm";
import type { DrizzleD1Database } from "drizzle-orm/d1";
import type * as schema from "~/lib/database/schema";
import {
  artifactDeletionItems,
  artifactDeletionJobs,
  reportPdfDerivatives,
} from "~/lib/database/schema";
import { buildPdfPresentationKey } from "~/lib/report-pdf/presentation";

type Database = DrizzleD1Database<typeof schema>;
type Source = Parameters<typeof buildPdfPresentationKey>[0];
function requireSegment(value: string) {
  if (
    !value ||
    value === "." ||
    value === ".." ||
    /[\\/]/u.test(value) ||
    value.includes("\u0000")
  )
    throw new Error("invalid-report-storage-segment");
}

// Use the database clock; the erasure job must outlast in-flight queue PUTs
// even when the writer exits before receiving an acknowledgement.
export async function registerPdfDerivative(
  db: Database,
  source: Source,
  uploading: boolean,
) {
  return registerReportArtifact(
    db,
    source,
    buildPdfPresentationKey(source),
    uploading,
  );
}

// A fenced source attempt needs the same account-erasure lifecycle as its PDF,
// including unsuccessful or late attempts whose key never becomes result_ref.
export async function registerReportArtifact(
  db: Database,
  source: Pick<Source, "patientId" | "reportId">,
  artifactKey: string,
  uploading: boolean,
) {
  requireSegment(source.patientId);
  requireSegment(source.reportId);
  if (!artifactKey.startsWith(`reports/${source.patientId}/`))
    throw new Error("invalid-report-storage-key");
  for (const segment of artifactKey.split("/")) requireSegment(segment);
  const until = uploading ? sql`unixepoch()+1800` : sql`unixepoch()`;
  const [row] = await db
    .insert(reportPdfDerivatives)
    .values({
      artifactKey,
      patientId: source.patientId,
      writeFenceUntil: until,
    })
    .onConflictDoUpdate({
      target: reportPdfDerivatives.artifactKey,
      set: {
        writeFenceUntil: sql`max(${reportPdfDerivatives.writeFenceUntil}, ${until})`,
      },
      setWhere: eq(reportPdfDerivatives.patientId, source.patientId),
    })
    .returning({ key: reportPdfDerivatives.artifactKey });
  if (!row) throw new Error("report-pdf-registration-lost");
}

export async function confirmPdfDerivative(db: Database, source: Source) {
  return confirmReportArtifact(
    db,
    source.patientId,
    buildPdfPresentationKey(source),
  );
}

export async function confirmReportArtifact(
  db: Database,
  patientId: string,
  artifactKey: string,
) {
  const registered = await db.query.reportPdfDerivatives.findFirst({
    columns: { artifactKey: true },
    where: and(
      eq(reportPdfDerivatives.patientId, patientId),
      eq(reportPdfDerivatives.artifactKey, artifactKey),
    ),
  });
  if (registered) return;
  // Invalidate an in-progress claim too. Never shorten a longer upload
  // drain; the next owner must inspect the whole prefix again.
  await db
    .update(artifactDeletionJobs)
    .set({
      status: "pending",
      completedAt: null,
      updatedAt: new Date(),
    })
    .where(
      and(
        eq(artifactDeletionJobs.sourceType, "account"),
        eq(artifactDeletionJobs.sourceId, patientId),
        inArray(artifactDeletionJobs.status, ["processing", "completed"]),
      ),
    );
  throw new Error("report-pdf-owner-gone");
}

// Include all pre-registry versions, even if their source report was removed
// years ago. Persist the actual keys before deletion. Always restart at page
// one: the successfully processed page no longer exists.
export async function inventoryAccountPrefix(
  db: Database,
  r2: Pick<R2Bucket, "list">,
  job: { id: string; sourceId: string; sourceType: string },
  now: Date,
  family: "reports" | "documents",
) {
  if (job.sourceType !== "account") return false;
  requireSegment(job.sourceId);
  const prefix = `${family}/${job.sourceId}/`;
  const page = await r2.list({ prefix, limit: 50 });
  const keys = page.objects.map(({ key }) => {
    if (!key.startsWith(prefix)) throw new Error("invalid-report-prefix");
    return key;
  });
  for (let offset = 0; offset < keys.length; offset += 10) {
    await db
      .insert(artifactDeletionItems)
      .values(
        keys.slice(offset, offset + 10).map((artifactKey) => ({
          id: crypto.randomUUID(),
          jobId: job.id,
          artifactType: "account-artifact",
          artifactKey,
          status: "pending" as const,
          createdAt: now,
          updatedAt: now,
        })),
      )
      .onConflictDoUpdate({
        target: [
          artifactDeletionItems.jobId,
          artifactDeletionItems.artifactKey,
        ],
        set: { status: "pending", completedAt: null, updatedAt: now },
      });
  }
  return page.truncated;
}
