type SweepInput = {
  db: D1Database;
  r2: Pick<R2Bucket, "delete" | "list">;
  kv?: Pick<KVNamespace, "get" | "put" | "delete">;
  now?: Date;
};

// Limit each prefix to four indexed reads, four pages and four bulk deletes.
// A KV bookmark is only a scan hint: duplicating any page is safe. Store it
// only after a successful pass so transient failures cannot skip deletions.
async function sweep(input: SweepInput, kind: "checkpoint" | "review") {
  const checkpoint = kind === "checkpoint";
  const prefix = checkpoint ? "trial-match-checkpoints/" : "insights/";
  const bookmark = `cleanup:v1:${kind}`;
  const cutoff = (input.now ?? new Date()).getTime() - 24 * 60 * 60_000;
  const start = await input.kv?.get(bookmark);
  let cursor = start ?? undefined;
  let deleted = 0;
  for (let pageIndex = 0; pageIndex < 4; pageIndex++) {
    const page = await input.r2.list({ prefix, cursor, limit: 500 });
    const candidates = page.objects
      .filter((o) => o.key.startsWith(prefix) && o.uploaded.getTime() <= cutoff)
      .map((o) => o.key);
    // Only the new, unique manual publication keys are eligible. All prior
    // formats and worker extraction revisions are retained for lineage.
    const reviews = checkpoint
      ? []
      : candidates.flatMap((key) => {
          const match =
            /^insights\/[^/]+\/[^/]+\/([^/]+)\/review-[0-9a-f-]{36}\.(?:md|txt)$/u.exec(
              key,
            );
          return match ? [{ key, jobId: match[1] }] : [];
        });
    if (checkpoint ? candidates.length : reviews.length) {
      const query = checkpoint
        ? input.db
            .prepare(`SELECT v.value AS artifactKey FROM json_each(?) v
            WHERE NOT EXISTS (SELECT 1 FROM trial_match_checkpoints WHERE artifact_key=v.value)
              AND NOT EXISTS (SELECT 1 FROM trial_match_manifests WHERE search_artifact_key=v.value)
              AND NOT EXISTS (SELECT 1 FROM trial_match_assessment_batches WHERE input_artifact_key=v.value)
              AND NOT EXISTS (SELECT 1 FROM trial_match_assessment_batches WHERE result_artifact_key=v.value)`)
            .bind(JSON.stringify(candidates))
        : input.db
            .prepare(`SELECT json_extract(v.value,'$.key') AS artifactKey FROM json_each(?) v
            WHERE NOT EXISTS (SELECT 1 FROM document_insights i
              WHERE i.job_id=json_extract(v.value,'$.jobId')
                AND (i.markdown_storage_key=json_extract(v.value,'$.key')
                  OR i.extracted_text_storage_key=json_extract(v.value,'$.key')))`)
            .bind(JSON.stringify(reviews));
      const unreferenced = await query.all<{ artifactKey: string }>();
      const keys = unreferenced.results.map((row) => row.artifactKey);
      const [first] = keys;
      if (keys.length === 1 && first) await input.r2.delete(first);
      else if (keys.length) await input.r2.delete(keys);
      deleted += keys.length;
    }
    cursor = page.truncated ? page.cursor : undefined;
    if (!cursor) break;
  }
  if (cursor) await input.kv?.put(bookmark, cursor);
  else if (start) await input.kv?.delete(bookmark);
  return deleted;
}

export function cleanupOrphanedTrialMatchCheckpointArtifacts(
  input: SweepInput,
) {
  return sweep(input, "checkpoint");
}

export function cleanupOrphanedReviewArtifacts(input: SweepInput) {
  return sweep(input, "review");
}
