// @vitest-environment node
import { readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { expect, it, vi } from "vitest";
import {
  DEPLOYMENT_ORDER,
  parseJsonc,
} from "../scripts/deploy-all-workers.mjs";
import {
  applyCutover,
  drainQuery,
  inventory,
  pinnedDrainQuery,
  repositoryMigrations,
} from "../scripts/release/cutover.mjs";
import { canonical, signManifest } from "../scripts/release/manifest.mjs";
import {
  assertStagingQualified,
  promoteQualifiedApp,
} from "../scripts/release/verify-qualified-graph.mjs";
import { loadMigrations, replayMigrationFiles } from "./utils/migration-runner";

const sha = "a".repeat(40);
const key = "test-only";
const files = repositoryMigrations();
const versions = Object.fromEntries(
  DEPLOYMENT_ORDER.map((path, i) => [
    path,
    `abc12345-abcd-abcd-abcd-${String(i + 1).padStart(12, "0")}`,
  ]),
);
const sign = (body: object) => signManifest(canonical(body), key);
function fixture(environment = "staging", appliedCount = 104) {
  const env = {
    GITHUB_SHA: sha,
    VERIFIED_SHA: sha,
    BROWSER_VERIFIED_SHA: sha,
    GITHUB_REF: "refs/heads/main",
    GITHUB_RUN_ID: "123",
    GITHUB_RUN_ATTEMPT: "1",
    CLOUDFLARE_ACCOUNT_ID: "b".repeat(32),
  };
  const live = {
    names: files.slice(0, appliedCount),
    versions: { ...versions },
    traffic: 100,
    qualified: false,
    work: {
      leases: 0,
      jobs: 0,
      activeExports: 0,
      unsafeRefreshes: 0,
      historicalReviews: 0,
      activationRevision: 1,
    },
  };
  const write = vi.fn();
  const run = (args: string[], mutate = false) => {
    expect(args.includes("--env")).toBe(environment === "staging");
    if (environment === "staging")
      expect(args[args.indexOf("--env") + 1]).toBe("staging");
    if (mutate) {
      write(args);
      if (args[0] === "d1") live.names = files;
      return "";
    }
    if (args[0] === "deployments")
      return JSON.stringify({
        versions: [
          {
            percentage: live.traffic,
            version_id: live.versions[args[args.indexOf("--config") + 1] ?? ""],
          },
        ],
      });
    const sql = args[args.indexOf("--command") + 1];
    const results = sql?.includes("d1_migrations")
      ? live.names.map((name) => ({ name }))
      : sql?.includes("sqlite_schema")
        ? [
            {
              name: "case_refresh_items",
              sql: "CREATE TABLE case_refresh_items(id)",
            },
          ]
        : sql === drainQuery || sql === pinnedDrainQuery
          ? [live.work]
          : live.qualified
            ? [{ sha }]
            : [];
    return JSON.stringify([{ success: true, results }]);
  };
  return {
    env,
    write,
    live,
    run,
    apply: () => applyCutover(environment, env, sha, run),
  };
}

it("applies staging SQL without a freeze and still checks durable work and activation", () => {
  const { apply, write, live } = fixture("staging", 101);
  live.work.jobs = 1;
  expect(apply).toThrow("durable_work_outstanding");
  expect(write).not.toHaveBeenCalled();
  live.work.jobs = 0;
  apply();
  expect(write).toHaveBeenCalledExactlyOnceWith([
    "d1",
    "migrations",
    "apply",
    "DB",
    "--remote",
    "--config",
    "wrangler.jsonc",
    "--env",
    "staging",
  ]);
  const changed = fixture("staging");
  changed.write.mockImplementationOnce(() => {
    changed.live.work.activationRevision++;
  });
  expect(changed.apply).toThrow("activation_changed");
});

it("applies production migrations after browser qualification without operator input", () => {
  const { apply, write } = fixture("production", 110);
  apply();
  expect(write).toHaveBeenCalledExactlyOnceWith([
    "d1",
    "migrations",
    "apply",
    "DB",
    "--remote",
    "--config",
    "wrangler.jsonc",
  ]);
});

it("rejects missing staging qualification, drift, split traffic, live admissions and unsafe refreshes", () => {
  const { env, apply, live, write } = fixture("production", 105);
  env.BROWSER_VERIFIED_SHA = "";
  expect(apply).toThrow("Revision mismatch");
  env.BROWSER_VERIFIED_SHA = sha;
  live.traffic = 50;
  expect(apply).toThrow("ambiguous_worker");
  live.traffic = 100;
  live.work.leases = 1;
  expect(apply).toThrow("durable_work");
  live.work.leases = 0;
  live.work.activeExports = 1;
  expect(apply).toThrow("durable_work");
  live.work.activeExports = 0;
  live.work.unsafeRefreshes = 1;
  expect(apply).toThrow("durable_work");
  live.work.unsafeRefreshes = 0;
  live.names.splice(9, 1);
  expect(apply).toThrow("history_mismatch");
  expect(write).not.toHaveBeenCalled();
});

it("stops if Worker traffic or historical reviews change during apply", () => {
  const job = fixture("staging", 105);
  job.write.mockImplementationOnce(() => {
    job.live.versions["wrangler.pdf.jsonc"] =
      "00000000-abcd-abcd-abcd-000000000001";
  });
  expect(job.apply).toThrow("worker_changed");
  const later = fixture("production", 110);
  later.write.mockImplementationOnce(() => {
    later.live.work.historicalReviews++;
  });
  expect(later.apply).toThrow("review_count_changed");
});

it("checks outstanding production work even if the schema is current", () => {
  const { apply, live, write } = fixture("production", files.length);
  live.work.jobs = 1;
  expect(apply).toThrow("durable_work");
  live.work.jobs = 0;
  apply();
  expect(write).not.toHaveBeenCalled();
});

it("keeps staging graph qualification separate from migration checks", () => {
  const { apply, live, write, run } = fixture("staging", files.length);
  apply();
  expect(() => assertStagingQualified(sha, inventory("staging", run))).toThrow(
    "unqualified",
  );
  live.qualified = true;
  const db = inventory("staging", run);
  assertStagingQualified(sha, db);
  expect(() => assertStagingQualified("b".repeat(40), db)).toThrow(
    "unqualified",
  );
  expect(write).not.toHaveBeenCalled();
});

it("allows a promotion only for a current, qualified, signed graph", () => {
  const { run, live, write } = fixture("production", files.length);
  const manifest = {
    schemaVersion: 2,
    browserVerifiedSha: sha,
    runtimeMode: "case_refresh",
    gitSha: sha,
    environment: "production",
    migrationHighWaterMark: files.at(-1)?.slice(0, -4),
    workerVersions: versions,
  };
  function promote(overrides: object) {
    promoteQualifiedApp(
      sign({ ...manifest, ...overrides }),
      key,
      "production",
      sha,
      run,
    );
  }
  expect(() => promote({})).toThrow("unqualified");
  live.qualified = true;
  for (const change of [
    { migrationHighWaterMark: "0100_document_queue_lease" },
    { browserVerifiedSha: "b".repeat(40) },
    { environment: "staging" },
    { workerVersions: { ...versions, "wrangler.pdf.jsonc": "old-writer" } },
  ])
    expect(() => promote(change)).toThrow();
  expect(write).not.toHaveBeenCalled();
  promote({});
  expect(write).toHaveBeenCalledOnce();
});

it("pins the selected pre-0104 review across a prior refresh_existing and coalesces the next admission", async () => {
  const sql = new DatabaseSync(":memory:");
  try {
    const migrations = await loadMigrations();
    await replayMigrationFiles(
      (statement) => sql.exec(statement),
      migrations.slice(0, 104),
    );
    sql.exec(`
      INSERT INTO user(id,name,email,emailVerified,role,image,createdAt,updatedAt)
        VALUES('p','Test','test@example.test',1,'admin','fixture.png',1,1);
      INSERT INTO patient_context_snapshots(id,patient_id,snapshot_level,input_hash,document_count,summary,generated_at,created_at,last_accessed_at)
        VALUES('snap','p','patient','hash',1,'synthetic',1,1,1);
      INSERT INTO release_sets(id,git_sha,lockfile_digest,migration_high_water_mark,manifest_digest,manifest_signature,created_at,updated_at)
        VALUES('r','${sha}','lock','0103','digest','fixture',1,1);
      INSERT INTO release_set_events(event_id,release_set_id,actor_id,event_type,activation_scope,revision,reason,occurred_at)
        VALUES('e','r','p','activated','refresh_existing',1,'fixture',1);
      INSERT INTO case_refreshes(id,patient_id,trigger,actor_kind,billing_owner_id,snapshot_id,release_set_id,policy_version,status,idempotency_key,created_at,updated_at)
        VALUES('old','p','operator','user','p','snap','r','v','waiting_for_review','original',1,1);`);
    expect(sql.prepare(drainQuery).get()).toMatchObject({ unsafeRefreshes: 1 });
    sql.exec(`INSERT INTO patient_analysis_state(id,patient_id,report_family,currentness,refresh_id,snapshot_id,release_set_id,updated_at)
      VALUES('state','p','guideline_analysis','review_required','old','snap','r',1);`);
    const job = fixture();
    const run = (args: string[], write = false) => {
      if (write) {
        for (const migration of migrations.slice(104)) sql.exec(migration.sql);
      } else if (args.includes(drainQuery) || args.includes(pinnedDrainQuery)) {
        return JSON.stringify([
          {
            success: true,
            results: sql
              .prepare(
                args.includes(drainQuery) ? drainQuery : pinnedDrainQuery,
              )
              .all(),
          },
        ]);
      }
      return job.run(args, write);
    };
    applyCutover("staging", job.env, sha, run);
    sql.exec(`INSERT INTO case_refreshes(id,patient_id,trigger,actor_kind,billing_owner_id,snapshot_id,release_set_id,policy_version,status,idempotency_key,created_at,updated_at,activation_revision)
      VALUES('new','p','operator','user','p','snap','r','v','planned','retry',2,2,1) ON CONFLICT DO NOTHING;
      UPDATE patient_analysis_state SET currentness='current', artifact_id='result' WHERE refresh_id='old';`);
    expect(
      sql.prepare("SELECT id, activation_revision FROM case_refreshes").all(),
    ).toEqual([{ id: "old", activation_revision: 1 }]);
    expect(
      sql
        .prepare("SELECT currentness,artifact_id FROM patient_analysis_state")
        .get(),
    ).toEqual({ currentness: "current", artifact_id: "result" });
    const db = inventory("staging", job.run);
    const actual = {
      ...db,
      query: (statement: string) => sql.prepare(statement).all(),
    };
    expect(() => assertStagingQualified(sha, actual)).toThrow("unqualified");
    sql
      .prepare("UPDATE release_sets SET migration_high_water_mark=?")
      .run(files.at(-1)?.slice(0, -4) ?? "");
    for (const path of DEPLOYMENT_ORDER) {
      const name = parseJsonc(readFileSync(path, "utf8")).name;
      sql
        .prepare(
          "INSERT INTO release_set_members(id, release_set_id, worker_name, worker_version_id, wrangler_config_digest, status, created_at, updated_at) VALUES(?, 'r', ?, ?, 'digest', 'verified', 1,1)",
        )
        .run(path, name, versions[path] ?? "");
    }
    assertStagingQualified(sha, actual);
    job.live.versions["wrangler.pdf.jsonc"] =
      "00000000-abcd-abcd-abcd-000000000001";
    expect(() => assertStagingQualified(sha, actual)).toThrow("unqualified");
  } finally {
    sql.close();
  }
});

it("applies pending SQL once on direct production deploys after automated checks", () => {
  const { env, live, run, write } = fixture("production", 110);
  env.BROWSER_VERIFIED_SHA = "";
  const direct = () => applyCutover("production-direct", env, sha, run);
  env.VERIFIED_SHA = "b".repeat(40);
  expect(direct).toThrow("Revision mismatch");
  env.VERIFIED_SHA = sha;
  live.work.activeExports = 1;
  expect(direct).toThrow("durable_work_outstanding");
  expect(write).not.toHaveBeenCalled();
  live.work.activeExports = 0;
  live.work.historicalReviews = 40;
  direct();
  direct();
  expect(write).toHaveBeenCalledExactlyOnceWith([
    "d1",
    "migrations",
    "apply",
    "DB",
    "--remote",
    "--config",
    "wrangler.jsonc",
  ]);
  expect(live.names).toEqual(files);
});
