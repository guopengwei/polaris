-- An environment has one deployment generation. A rollout fences forward
-- activation before it changes traffic and stays unqualified on partial failure.
CREATE TABLE release_graph_attestations (
  id text PRIMARY KEY NOT NULL,
  generation text NOT NULL,
  deploying integer NOT NULL,
  graph_digest text,
  release_set_id text REFERENCES release_sets(id) ON DELETE RESTRICT,
  manifest_digest text,
  verified_at integer,
  CONSTRAINT release_graph_singleton CHECK (id = 'global'),
  CONSTRAINT release_graph_deploying CHECK (deploying IN (0, 1)),
  CONSTRAINT release_graph_complete_attestation CHECK (release_set_id IS NULL OR
    (graph_digest IS NOT NULL AND manifest_digest IS NOT NULL AND verified_at IS NOT NULL))
);
--> statement-breakpoint
-- A prior Worker version can still receive requests during the rollout.
-- Once the first managed generation opens, fence every scoped writer.
CREATE TRIGGER release_activation_requires_qualified_graph
BEFORE INSERT ON release_set_events
WHEN NEW.activation_scope IS NOT NULL
  AND EXISTS(SELECT 1 FROM release_graph_attestations WHERE id='global')
BEGIN
  SELECT RAISE(IGNORE) WHERE NOT EXISTS (
    SELECT 1 FROM release_graph_attestations a WHERE a.id='global' AND a.deploying=0 AND a.graph_digest IS NOT NULL
    AND (
      (NEW.event_type='rolled_back' AND EXISTS(
        SELECT 1 FROM release_activations p
        WHERE p.id='global' AND p.previous_release_set_id=NEW.release_set_id))
      OR
      (NEW.event_type='activated' AND a.release_set_id=NEW.release_set_id
        AND a.graph_digest IS NOT NULL
        AND a.verified_at BETWEEN unixepoch()-86400 AND unixepoch()
        AND EXISTS(SELECT 1 FROM release_sets s WHERE s.id=NEW.release_set_id
          AND s.manifest_digest=a.manifest_digest AND s.status='prepared'))
    )
  );
END;
