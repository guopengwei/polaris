// The graph fence and pointer CAS run in the same D1 statement. The app
// never accepts an attestation from an HTTP request. Rollback is a re-selection
// of the previous signed contracts only, and cannot happen mid-rollout.
export const GUARDED_RELEASE_ACTIVATION = `INSERT INTO release_set_events (
  event_id, release_set_id, previous_release_set_id, actor_id, event_type,
  activation_scope, revision, reason, occurred_at
)
SELECT ?, ?, ?, ?, ?, ?, ?, ?, ?
WHERE NOT EXISTS (SELECT 1 FROM release_graph_attestations
  WHERE id='global' AND (deploying=1 OR graph_digest IS NULL))
AND CASE WHEN ?=1 THEN
  EXISTS(SELECT 1 FROM release_activations WHERE id='global' AND previous_release_set_id=?)
ELSE
  EXISTS(SELECT 1 FROM release_graph_attestations a JOIN release_sets s ON s.id=a.release_set_id
    WHERE a.id='global' AND a.release_set_id=? AND a.manifest_digest=?
      AND a.manifest_digest=s.manifest_digest AND a.graph_digest IS NOT NULL
      AND a.verified_at BETWEEN unixepoch()-86400 AND unixepoch() AND s.status='prepared')
END
RETURNING event_id AS eventId`;
