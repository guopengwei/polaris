/** Audit one bounded page. Unknown keys are retained for operator inspection;
 * jobs with a surviving owner are never classified as account-erasure orphans. */
export async function auditProfessionalArtifactOrphans(input: {
  db: D1Database;
  r2: Pick<R2Bucket, "list">;
  cursor?: string;
  now?: Date;
}) {
  const cutoff = (input.now ?? new Date()).getTime() - 7 * 86400_000;
  const page = await input.r2.list({
    prefix: "pro-reports/",
    limit: 100,
    cursor: input.cursor,
  });
  const orphanKeys: string[] = [];
  for (const object of page.objects) {
    if (object.uploaded.getTime() > cutoff) continue;
    const match =
      /^pro-reports\/(?:his-export|patient-education)\/([^/]+)\.(?:json|md)$/u.exec(
        object.key,
      );
    if (!match) continue;
    const owner = await input.db
      .prepare(
        "SELECT id FROM llm_jobs WHERE id = ? OR (worker = 'pro-reports' AND result_ref = ?) LIMIT 1",
      )
      .bind(match[1], object.key)
      .first();
    if (!owner) orphanKeys.push(object.key);
  }
  return {
    scanned: page.objects.length,
    orphanKeys,
    nextCursor: page.truncated ? page.cursor : undefined,
  };
}

export async function runProfessionalArtifactAudit(env: Env) {
  const cursor = await env.APP_KV.get("professional-artifact-audit:cursor");
  const result = await auditProfessionalArtifactOrphans({
    db: env.DB,
    r2: env.R2,
    cursor: cursor ?? undefined,
  });
  // Keep each page's findings durable across subsequent pages and daily runs.
  for (const key of result.orphanKeys) {
    await env.APP_KV.put(
      `professional-artifact-audit:orphan:${key}`,
      JSON.stringify({ key, detectedAt: new Date().toISOString() }),
    );
  }
  if (result.nextCursor)
    await env.APP_KV.put(
      "professional-artifact-audit:cursor",
      result.nextCursor,
    );
  else await env.APP_KV.delete("professional-artifact-audit:cursor");
  return {
    scanned: result.scanned,
    orphanCount: result.orphanKeys.length,
    more: Boolean(result.nextCursor),
  };
}
