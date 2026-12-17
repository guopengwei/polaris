type UnlinkedUpload = { id: string; storageKey: string };

const staleAfterSeconds = 60 * 60;
const seconds = (now: Date) => Math.floor(now.getTime() / 1000);

// Cancel the exact unpublished generation before deleting bytes. A committed
// or racing publication wins this CAS, so an uncertain acknowledgement can
// never cause deletion of referenced content. Keep the key until R2 confirms.
export async function retireUnlinkedUpload(
  db: D1Database,
  r2: Pick<R2Bucket, "delete">,
  intent: UnlinkedUpload,
  reason: string,
  now = new Date(),
  requireStale = true,
): Promise<boolean> {
  const match = await db
    .prepare(
      `UPDATE document_upload_attempts
       SET status='failed',last_error=?,updated_at=?
     WHERE id=? AND storage_key=? AND document_id IS NULL AND job_id IS NULL
       AND (status='failed' OR
         (status IN ('initializing','binary_stored') AND (? IS NULL OR updated_at <= ?)))
       AND NOT EXISTS (SELECT 1 FROM documents WHERE storage_key=?)
     RETURNING id`,
    )
    .bind(
      reason,
      seconds(now),
      intent.id,
      intent.storageKey,
      requireStale ? 1 : null,
      seconds(now) - staleAfterSeconds,
      intent.storageKey,
    )
    .first();
  if (!match) return false;
  await r2.delete(intent.storageKey);
  await db
    .prepare(
      `UPDATE document_upload_attempts SET storage_key=NULL,checksum=NULL
     WHERE id=? AND status='failed' AND storage_key=? AND document_id IS NULL AND job_id IS NULL`,
    )
    .bind(intent.id, intent.storageKey)
    .run();
  return true;
}

// Bound work independently of the paid-job dispatcher. Only unlinked intents
// can be retired here; payment recovery needs an authenticated request replay.
export async function cleanupAbandonedUploads(
  db: D1Database,
  r2: Pick<R2Bucket, "delete">,
  now = new Date(),
) {
  const rows = await db
    .prepare(
      `SELECT id, storage_key AS storageKey FROM document_upload_attempts a
       WHERE status IN ('initializing','failed','binary_stored') AND updated_at <= ?
         AND document_id IS NULL AND job_id IS NULL AND storage_key IS NOT NULL
         AND NOT EXISTS (SELECT 1 FROM documents d WHERE d.storage_key = a.storage_key)
       ORDER BY updated_at,id LIMIT 10`,
    )
    .bind(seconds(now) - staleAfterSeconds)
    .all<UnlinkedUpload>();
  let retired = 0;
  let errors = 0;
  for (const intent of rows.results) {
    try {
      if (await retireUnlinkedUpload(db, r2, intent, "abandoned_upload", now))
        retired++;
    } catch {
      // The key remains on the failed attempt for the next bounded pass.
      errors++;
    }
  }
  if (errors) throw new Error("document_upload_cleanup_pending");
  return retired;
}

// Runs for both confirmed and ambiguous PUTs. If D1 already erased the owner,
// the intent may be gone; reopen the independent prefix sweep instead. Do not
// shorten a writer drain, or let a concurrently finishing sweep hide this signal.
export async function reconcileOriginalUploadOwner(
  db: D1Database,
  patientId: string,
) {
  const erased = await db
    .prepare(`UPDATE artifact_deletion_jobs
    SET status='pending',completed_at=NULL,updated_at=unixepoch()
    WHERE source_type='account' AND source_id=? RETURNING id`)
    .bind(patientId)
    .first();
  if (erased) throw new Error("upload_owner_erased");
}
