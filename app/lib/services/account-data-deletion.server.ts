import { type Env, getR2Binding } from "@workers/shared/bindings";
import { and, eq } from "drizzle-orm";
import { db } from "~/lib/database/db.server";
import {
  artifactDeletionItems,
  artifactDeletionJobs,
  user,
} from "~/lib/database/schema";
import { processArtifactDeletionJob } from "./artifact-deletion.server";

/** Migration 0078 records the complete manifest in the same statement as user deletion.
 * Failed relational deletion cannot authorize any irreversible object cleanup.
 * Cleanup failures remain durable for the cleanup Worker's scheduled recovery.
 */
export async function deleteAccountR2Artifacts({
  accountId,
  env,
  database = db,
}: {
  accountId: string;
  env?: Env;
  database?: typeof db;
}): Promise<{ deletedObjectCount: number }> {
  const source = await database.query.user.findFirst({
    where: eq(user.id, accountId),
    columns: { id: true },
  });
  if (source) throw new Error("account-relational-deletion-required");
  const job = await database.query.artifactDeletionJobs.findFirst({
    where: and(
      eq(artifactDeletionJobs.sourceType, "account"),
      eq(artifactDeletionJobs.sourceId, accountId),
    ),
  });
  if (!job) return { deletedObjectCount: 0 };
  await processArtifactDeletionJob({
    db: database,
    r2: getR2Binding(env),
    jobId: job.id,
  });
  const completed = await database
    .select({ id: artifactDeletionItems.id })
    .from(artifactDeletionItems)
    .where(
      and(
        eq(artifactDeletionItems.jobId, job.id),
        eq(artifactDeletionItems.status, "completed"),
      ),
    );
  return { deletedObjectCount: completed.length };
}
