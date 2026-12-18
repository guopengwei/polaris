// @vitest-environment node
import { DatabaseSync } from "node:sqlite";
import { expect, it } from "vitest";
import { GUARDED_RELEASE_ACTIVATION } from "~/lib/case-refresh/release-attestation";
import { DEPLOYMENT_ORDER } from "../scripts/deploy-all-workers.mjs";
import {
  abandonGraphDeployment,
  attestPreparedGraph,
  beginGraphDeployment,
  finishGraphDeployment,
  getGraphAttestation,
} from "../scripts/release/graph-attestation.mjs";
import { replayMigrations } from "./utils/migration-runner";

const version = "00000000-0000-4000-8000-000000000001";
const idA = `release-${"a".repeat(32)}`;
const idB = `release-${"b".repeat(32)}`;
const digestA = `sha256:${"a".repeat(64)}`;
const digestB = `sha256:${"b".repeat(64)}`;
const graphA = Object.fromEntries(
  DEPLOYMENT_ORDER.map((path) => [path, version]),
);
const graphB = {
  ...graphA,
  "wrangler.pdf.jsonc": "00000000-0000-4000-8000-000000000002",
};

it("fences the old manifest on a same-commit companion change and still allows deliberate rollback", async () => {
  const db = new DatabaseSync(":memory:");
  try {
    await replayMigrations((sql) => db.exec(sql));
    const query = (sql: string) => db.prepare(sql).all();
    db.exec(`
      INSERT INTO user(id,name,email,emailVerified,role,createdAt,updatedAt)
        VALUES('admin','Test','admin@example.test',1,'admin',1,1);
      INSERT INTO release_sets(id,git_sha,lockfile_digest,migration_high_water_mark,manifest_digest,manifest_signature,created_at,updated_at)
        VALUES('${idA}','same-commit','lock','0115','${digestA}','fixture',1,1),
              ('${idB}','same-commit','lock','0115','${digestB}','fixture',1,1);
    `);
    const execute = (
      id: string,
      sha: string,
      revision: number,
      previous: string | null,
      isRollback = 0,
    ) =>
      db
        .prepare(GUARDED_RELEASE_ACTIVATION)
        .get(
          `e-${revision}`,
          id,
          previous,
          "admin",
          isRollback ? "rolled_back" : "activated",
          "future_runs_only",
          revision,
          "fixture",
          Math.floor(Date.now() / 1000),
          isRollback,
          id,
          id,
          sha,
        );
    expect(execute(idA, digestA, 1, null)).toBeUndefined();
    const epochA = beginGraphDeployment(query);
    finishGraphDeployment(query, epochA, graphA);
    attestPreparedGraph(
      query,
      epochA,
      { manifestDigest: digestA, workerVersions: graphA },
      idA,
    );
    const epochB = beginGraphDeployment(query);
    expect(execute(idA, digestA, 1, null)).toBeUndefined();
    // The schema also fences the prior app version while rollout is mixed.
    db.exec(`INSERT INTO release_set_events(event_id,release_set_id,actor_id,event_type,activation_scope,revision,reason,occurred_at)
      VALUES('old-app','${idA}','admin','activated','future_runs_only',1,'fixture',unixepoch())`);
    expect(() => beginGraphDeployment(query)).toThrow("already_open");
    finishGraphDeployment(query, epochB, graphB);
    expect(() =>
      attestPreparedGraph(
        query,
        epochA,
        { manifestDigest: digestA, workerVersions: graphA },
        idA,
      ),
    ).toThrow("stale");
    expect(() =>
      attestPreparedGraph(
        query,
        epochB,
        { manifestDigest: digestA, workerVersions: graphA },
        idA,
      ),
    ).toThrow("stale");
    expect(execute(idA, digestA, 1, null)).toBeUndefined();
    expect(query("SELECT * FROM release_activations")).toHaveLength(0);
    expect(query("SELECT * FROM release_set_events")).toHaveLength(0);
    attestPreparedGraph(
      query,
      epochB,
      { manifestDigest: digestB, workerVersions: graphB },
      idB,
    );
    expect(execute(idB, digestB, 1, null)).toEqual({ eventId: "e-1" });

    const epochC = beginGraphDeployment(query);
    finishGraphDeployment(query, epochC, graphA);
    attestPreparedGraph(
      query,
      epochC,
      { manifestDigest: digestA, workerVersions: graphA },
      idA,
    );
    db.exec(
      "UPDATE release_graph_attestations SET verified_at=unixepoch()-86401",
    );
    expect(execute(idA, digestA, 2, idB)).toBeUndefined();
    attestPreparedGraph(
      query,
      epochC,
      { manifestDigest: digestA, workerVersions: graphA },
      idA,
    );
    expect(execute(idA, digestA, 2, idB)).toEqual({ eventId: "e-2" });

    const interrupted = beginGraphDeployment(query);
    expect(execute(idB, digestB, 3, idA, 1)).toBeUndefined();
    abandonGraphDeployment(query, interrupted);
    expect(getGraphAttestation(query)).toMatchObject({
      deploying: 0,
      graphDigest: null,
      releaseSetId: null,
    });
    expect(execute(idB, digestB, 3, idA, 1)).toBeUndefined();
    const reconciled = beginGraphDeployment(query);
    finishGraphDeployment(query, reconciled, graphA);
    // An explicitly managed pointer rollback doesn't restore old binaries.
    expect(execute(idB, digestB, 3, idA, 1)).toEqual({ eventId: "e-3" });
    expect(
      query("SELECT active_release_set_id,revision FROM release_activations"),
    ).toEqual([{ active_release_set_id: idB, revision: 3 }]);
  } finally {
    db.close();
  }
});

it("keeps the three-worker fixture graph separate from v1", async () => {
  const { graphDigest } = await import(
    "../scripts/release/graph-attestation.mjs"
  );
  const versions = {
    "wrangler.workflows.jsonc": version,
    "wrangler.v2.jsonc": version,
    "wrangler.ops.jsonc": version,
  };
  expect(graphDigest(versions, "v2")).toMatch(/^sha256:/);
  expect(() => graphDigest(versions, "v1")).toThrow();
  expect(() => graphDigest(graphA, "v2")).toThrow();
  expect(() =>
    graphDigest({ ...versions, "wrangler.doc.jsonc": version }, "v2"),
  ).toThrow();
  expect(() => graphDigest({ "wrangler.v2.jsonc": version }, "v2")).toThrow();
});
