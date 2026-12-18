import { randomUUID } from "node:crypto";
import { pathToFileURL } from "node:url";
import { releaseTarget } from "../deploy-all-workers.mjs";
import { inventory } from "./cutover.mjs";
import { canonical, sha256 } from "./manifest.mjs";

const uuid = /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/iu;
const digest = /^sha256:[a-f0-9]{64}$/u;
const releaseId = /^release-[a-f0-9]{32}$/u;

export function graphDigest(versions, target = "v1") {
  const { order } = releaseTarget(target);
  if (
    Object.keys(versions).length !== order.length ||
    order.some(
      (path) =>
        !Object.hasOwn(versions, path) ||
        typeof versions[path] !== "string" ||
        !uuid.test(versions[path]),
    )
  ) {
    throw new Error("release_graph_incomplete");
  }
  return sha256(JSON.stringify(canonical(versions)));
}

export function beginGraphDeployment(query, generation = randomUUID()) {
  if (!uuid.test(generation)) throw new Error("invalid_deployment_generation");
  const rows = query(`INSERT INTO release_graph_attestations
    (id,generation,deploying) VALUES ('global','${generation}',1)
    ON CONFLICT(id) DO UPDATE SET generation=excluded.generation,deploying=1,
      graph_digest=NULL,release_set_id=NULL,manifest_digest=NULL,verified_at=NULL
    WHERE deploying=0 RETURNING generation`);
  if (rows[0]?.generation !== generation)
    throw new Error("release_graph_deployment_already_open");
  return generation;
}

export function finishGraphDeployment(query, generation, versions) {
  if (!uuid.test(generation)) throw new Error("invalid_deployment_generation");
  const hash = graphDigest(versions);
  const rows = query(`UPDATE release_graph_attestations SET deploying=0,
    graph_digest='${hash}' WHERE id='global' AND generation='${generation}'
    AND deploying=1 RETURNING generation`);
  if (rows[0]?.generation !== generation)
    throw new Error("release_graph_deployment_superseded");
}

export function getGraphAttestation(query) {
  return query(`SELECT generation,deploying,graph_digest AS graphDigest,
    release_set_id AS releaseSetId,manifest_digest AS manifestDigest,verified_at AS verifiedAt
    FROM release_graph_attestations WHERE id='global'`)[0];
}

export function attestPreparedGraph(query, generation, manifest, id) {
  if (
    !uuid.test(generation) ||
    !releaseId.test(id) ||
    !digest.test(manifest.manifestDigest)
  )
    throw new Error("invalid_release_attestation");
  const hash = graphDigest(manifest.workerVersions);
  const rows = query(`UPDATE release_graph_attestations
    SET release_set_id='${id}',manifest_digest='${manifest.manifestDigest}',verified_at=unixepoch()
    WHERE id='global' AND generation='${generation}' AND deploying=0 AND graph_digest='${hash}'
    AND EXISTS (SELECT 1 FROM release_sets WHERE id='${id}'
      AND manifest_digest='${manifest.manifestDigest}' AND status IN ('prepared','active'))
    RETURNING generation`);
  if (rows[0]?.generation !== generation)
    throw new Error("release_graph_attestation_stale");
}

// Emergency only, after proving the other deploy process cannot write again.
// Abandon does not qualify a partial deployment.
export function abandonGraphDeployment(query, generation) {
  if (!uuid.test(generation)) throw new Error("invalid_deployment_generation");
  const rows = query(`UPDATE release_graph_attestations SET deploying=0
    WHERE id='global' AND generation='${generation}' AND deploying=1
    RETURNING generation`);
  if (rows[0]?.generation !== generation)
    throw new Error("release_graph_deployment_superseded");
}

if (
  process.argv[1] &&
  pathToFileURL(process.argv[1]).href === import.meta.url
) {
  const [action, environment, generation, ...extra] = process.argv.slice(2);
  if (
    extra.length ||
    (!(action === "status" && !generation) && action !== "abandon")
  )
    throw new Error(
      "Expected status <environment> or abandon <environment> <generation>",
    );
  const { query } = inventory(environment);
  if (action === "abandon") abandonGraphDeployment(query, generation);
  console.log(JSON.stringify(getGraphAttestation(query) ?? null));
}
