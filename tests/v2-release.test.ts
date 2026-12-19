// @vitest-environment node
import { DatabaseSync } from "node:sqlite";
import { expect, it } from "vitest";
import { replayMigrations } from "./utils/migration-runner";

it("replays a fresh v2 database without any v1 records or schema", async () => {
  const db = new DatabaseSync(":memory:");
  try {
    await replayMigrations((sql) => db.exec(sql), "drizzle/v2");
    expect(db.prepare("select version from care_space_identity").get()).toEqual(
      { version: "polaris-v2" },
    );
    expect(db.prepare("pragma foreign_key_check").all()).toEqual([]);
    expect(() => db.prepare("select * from case_refreshes")).toThrow();
  } finally {
    db.close();
  }
});

import {
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pendingV2, v2Journal } from "../scripts/db/v2-migrations.mjs";
import { pendingMigrations } from "../scripts/release/migration-history.mjs";
import {
  v2Bindings,
  validateV2Configs,
} from "../scripts/release/v2-config.mjs";

it("refuses cross-version identities, histories and broken replay", () => {
  const id = v2Bindings("wrangler.v2.jsonc", "development").d1_databases[0]
    ?.database_id;
  const v1 = "f4633917-94b2-44f1-b162-2be74bef6a12";
  expect(() => pendingMigrations([], "staging", id, () => [])).toThrow(
    /identity/,
  );
  expect(() => pendingV2(v1, [], [])).toThrow(/identity/);
  expect(() => pendingV2(id, ["0000_v1.sql"], [])).toThrow(/history/);
  expect(() => pendingV2(id, [], ["user"])).toThrow(/history/);
  expect(pendingV2(id, [], [])).toEqual(v2Journal());
  expect(() => v2Journal([{ idx: 1, tag: "0000_init" }])).toThrow();
});
it("checks complete D1 definitions at the recorded upgrade boundary including guards and views", async () => {
  const { unstable_splitSqlQuery } = await import("wrangler");
  const id = v2Bindings("wrangler.v2.jsonc", "development").d1_databases[0]
    ?.database_id;
  const db = new DatabaseSync(":memory:");
  const definitions = () =>
    db
      .prepare(
        "SELECT type,name,sql FROM sqlite_schema WHERE sql IS NOT NULL AND name NOT GLOB 'sqlite_*' ORDER BY type,name",
      )
      .all();
  const files = v2Journal();
  const apply = (name: string) => {
    for (const part of unstable_splitSqlQuery(
      readFileSync("drizzle/v2/" + name, "utf8"),
    ))
      db.exec(part);
  };
  try {
    for (const name of files.slice(0, 51)) apply(name);
    expect(pendingV2(id, files.slice(0, 51), definitions())).toEqual(
      files.slice(51),
    );
    for (const name of files.slice(51)) apply(name);
    expect(pendingV2(id, files, definitions())).toEqual([]);
    for (const change of [
      "DROP TRIGGER document_clock",
      "DROP TRIGGER pdf_clock; CREATE TRIGGER pdf_clock BEFORE UPDATE ON artifact_pdfs BEGIN SELECT 1; END",
      "DROP VIEW translation_jobs; CREATE VIEW translation_jobs AS SELECT 1",
      "DROP INDEX guide_due",
      "ALTER TABLE care_documents ADD unknown_column INTEGER",
      "CREATE TRIGGER untracked AFTER INSERT ON care_documents BEGIN SELECT 1; END",
    ]) {
      db.exec("SAVEPOINT intact; " + change);
      expect(() => pendingV2(id, files, definitions())).toThrow(/schema/);
      db.exec("ROLLBACK TO intact; RELEASE intact");
    }
  } finally {
    db.close();
  }
});
it.each([
  "d1_databases",
  "r2_buckets",
  "queues",
  "workflows",
  "durable_objects",
])("rejects a substituted %s before build", (field) => {
  expect(() =>
    validateV2Configs((file: string) => {
      const config = JSON.parse(readFileSync(file, "utf8"));
      if (file === "wrangler.ops.jsonc")
        config.env.staging[field] = config[field];
      return config;
    }),
  ).toThrow(/bindings/);
});

it("replays each statement as split by the installed Wrangler CLI", async () => {
  const { unstable_splitSqlQuery } = await import("wrangler");
  const db = new DatabaseSync(":memory:");
  try {
    for (const name of v2Journal()) {
      const sql = readFileSync("drizzle/v2/" + name, "utf8");
      for (const part of unstable_splitSqlQuery(sql)) db.exec(part);
    }
    expect(db.prepare("PRAGMA foreign_key_check").all()).toEqual([]);
  } finally {
    db.close();
  }
});

import { vi } from "vitest";
import { loadManifest } from "../scripts/env/manifest.mjs";
import { validateV2Environment } from "../scripts/release/v2-config.mjs";
import {
  bundleIdentity,
  verifyBuiltBindings,
} from "../scripts/v2/verify-build.mjs";

function generated(file: string) {
  const built = {
    ...v2Bindings(file, "staging"),
    main: "index.js",
    targetEnvironment: "staging",
    compatibility_date: "2026-09-03",
    compatibility_flags: ["nodejs_compat"],
    workers_dev: false,
    preview_urls: false,
  };
  built.d1_databases[0]!.migrations_dir = "../../drizzle/v2";
  return built;
}

it("rejects added bindings and exposure paths on generated Workers", () => {
  const file = "wrangler.workflows.jsonc";
  const built = generated(file);
  verifyBuiltBindings(file, built, "staging");
  for (const extra of [
    {
      durable_objects: { bindings: [{ name: "ROOM", script_name: "polaris" }] },
    },
    { triggers: { crons: ["* * * * *"] } },
    { assets: { directory: "../../build/client" } },
    { ai: { binding: "AI" } },
    { workers_dev: true },
    { preview_urls: true },
    { compatibility_date: "2026-08-27" },
    { services: [{ binding: "V1", service: "polaris" }] },
    { routes: ["example.test/*"] },
    { unreviewed_resource: {} },
  ])
    expect(() =>
      verifyBuiltBindings(file, { ...built, ...extra }, "staging"),
    ).toThrow(/bindings/);
});

it("pins emitted code and config for the rehearsal without reading fixture secrets", () => {
  const path = mkdtempSync(join(tmpdir(), "care-bundle-"));
  try {
    mkdirSync(join(path, "assets"));
    writeFileSync(join(path, "assets/app.js"), "a");
    writeFileSync(join(path, "wrangler.json"), "{}");
    writeFileSync(join(path, "assets/style.css"), "b");
    const first = bundleIdentity(path);
    expect(first.files).toBe(3);
    expect(first.sha256).toMatch(/^[0-9a-f]{64}$/);
    writeFileSync(join(path, ".dev.vars"), "fake");
    expect(bundleIdentity(path)).toEqual(first);
    writeFileSync(join(path, "assets/app.js"), "b");
    const second = bundleIdentity(path);
    expect(second.sha256).not.toBe(first.sha256);
    writeFileSync(join(path, "wrangler.json"), '{"main":"other.js"}');
    expect(bundleIdentity(path).sha256).not.toBe(second.sha256);
  } finally {
    rmSync(path, { recursive: true, force: true });
  }
});

it("rejects a generated environment substitution and isolates fixture secrets", () => {
  const file = "wrangler.ops.jsonc";
  const built = generated(file);
  verifyBuiltBindings(file, built, "staging");
  expect(() =>
    verifyBuiltBindings(
      file,
      { ...built, queues: v2Bindings(file, "production").queues },
      "staging",
    ),
  ).toThrow();
  expect(() => verifyBuiltBindings(file, built, "development")).toThrow();
  expect(validateV2Environment()).toEqual([
    "V2_SESSION_SECRET",
    "V2_FIXTURE_WEBHOOK_SECRET",
  ]);
  expect(() =>
    validateV2Environment({ targets: ["wrangler.jsonc"] }),
  ).toThrow();
  vi.stubEnv("POLARIS_TARGET", "v2");
  try {
    expect(() => loadManifest()).toThrow(/v1/);
  } finally {
    vi.unstubAllEnvs();
  }
});

it("rejects partial activation and preserves the case entry once v2 has writes", async () => {
  const { verifyFixtureManifest, recoveryFor, fixtureInputs } = await import(
    "../scripts/release/v2-attestation.mjs"
  );
  const { signManifest, canonical } = await import(
    "../scripts/release/manifest.mjs"
  );
  const { v2Order } = await import("../scripts/release/v2-config.mjs");
  const versions = Object.fromEntries(
    v2Order.map((name) => [name, crypto.randomUUID()]),
  );
  const head = "a".repeat(40);
  const key = crypto.randomUUID();
  const payload = {
    schemaVersion: 2,
    environment: "staging",
    runtimeMode: "care_space_fixture",
    gitSha: head,
    browserVerifiedSha: head,
    workerVersions: versions,
    ...fixtureInputs(),
  };
  const signed = signManifest(canonical(payload), key);
  expect(() =>
    verifyFixtureManifest(signed, key, "staging", head, versions),
  ).not.toThrow();
  expect(() =>
    verifyFixtureManifest(signed, key, "production", head, versions),
  ).toThrow();
  expect(() =>
    verifyFixtureManifest(signed, key, "staging", head, {
      ...versions,
      "wrangler.ops.jsonc": crypto.randomUUID(),
    }),
  ).toThrow();
  expect(() =>
    verifyFixtureManifest(signed, key, "staging", head, {}),
  ).toThrow();
  expect(recoveryFor({ writes: 0, unresolved: 0 })).toBe("restore-entry");
  expect(recoveryFor({ writes: 1, unresolved: 0 })).toBe(
    "preserve-and-reconcile",
  );
  expect(recoveryFor({ writes: 0, unresolved: 1 })).toBe(
    "preserve-and-reconcile",
  );
});

it("keeps synthetic rehearsal state isolated from the normal local demo", async () => {
  const { localState } = await import("../scripts/v2/local-state.mjs");
  expect(localState("0123456789abcdef")).toBe(
    ".wrangler/v2-rehearsal-0123456789abcdef",
  );
  expect(() => localState("../v1")).toThrow();
  expect(() => localState("state")).toThrow();
});

it("keeps the offline clinical review modules out of v2 runtime builds", async () => {
  const { build } = await import("vite");
  const { offlineReviewBoundary } = await import(
    "../config/v2/offline-review.vite"
  );
  const compile = (target: string) =>
    build({
      configFile: false,
      logLevel: "silent",
      plugins: [offlineReviewBoundary()],
      build: { write: false, rollupOptions: { input: target } },
    });
  for (const target of [
    "app/lib/v2/qualification.server.ts",
    "app/lib/v2/report-sources.server.ts",
    "app/lib/v2/trial-history.server.ts",
    "app/lib/v2/trial.server.ts",
    "workers/workflows/report-preview.ts",
  ]) {
    await expect(compile(target)).rejects.toThrow(/offline clinical review/i);
  }
  await expect(compile("app/lib/v2/quantities.ts")).resolves.toBeDefined();
});

it("reserves the NeoPolaris custom domain for v2 production Web", () => {
  const web = JSON.parse(readFileSync("wrangler.v2.jsonc", "utf8"));
  expect(web.routes).toEqual([
    { pattern: "neopolaris.dpath.ai", custom_domain: true },
  ]);
  expect(web.env.staging.routes).toEqual([]);
  expect(web.env.development.routes).toEqual([]);
  expect(web.env.staging.workers_dev).toBe(true);
  expect(web.vars.CARE_SPACE_MODE).toBe("private");
  expect(web.d1_databases[0].database_name).toBe("polaris-v2-live-db");
  expect(web.env.staging.vars.CARE_SPACE_MODE).toBe("fixture");
  for (const file of [
    "wrangler.workflows.jsonc",
    "wrangler.ops.jsonc",
    "wrangler.jsonc",
  ]) {
    expect(readFileSync(file, "utf8")).not.toContain("neopolaris.dpath.ai");
  }
});

it.each(["staging", "production"])(
  "keeps %s v2 identities separate from v1 and from local rehearsal",
  async (environment) => {
    const { databaseId } = await import("../scripts/v2/database.mjs");
    const { migrateV2 } = await import("../scripts/db/v2-migrations.mjs");
    const key = `POLARIS_V2_${environment.toUpperCase()}_DATABASE_ID`;
    const id = crypto.randomUUID();
    expect(databaseId(environment, { [key]: id }, true)).toBe(id);
    for (const value of [
      undefined,
      "wrong",
      "21a473f4-af38-4506-9ee2-f9cabb705b55",
      databaseId("development"),
      "f4633917-94b2-44f1-b162-2be74bef6a12",
      "cda78400-d9a2-4fa8-8631-7b881c4dce81",
    ]) {
      expect(() => databaseId(environment, { [key]: value }, true)).toThrow(
        /separate/,
      );
    }
    expect(() =>
      databaseId(
        environment,
        {
          POLARIS_V2_PRODUCTION_DATABASE_ID: id,
          POLARIS_V2_STAGING_DATABASE_ID: id,
        },
        true,
      ),
    ).toThrow(/separate/);
    const run = vi.fn();
    vi.stubEnv(key, undefined);
    try {
      for (const args of [
        ["--remote"],
        ["--env", "development"],
        ["--env", environment],
      ]) {
        expect(() => migrateV2(args, run)).toThrow();
      }
      expect(run).not.toHaveBeenCalled();
    } finally {
      vi.unstubAllEnvs();
    }
  },
);

it.each(["staging", "production"])(
  "protects the %s profile chooser and rejects the v1 hostname",
  async (environment) => {
    const { checkDemoRequest } = await import("../workers/web/demo-access");
    const { vars } = v2Bindings("wrangler.v2.jsonc", environment);
    const password = crypto.randomUUID();
    const env = { ...vars, V2_DEMO_PASSWORD: password };
    const origin = vars.CARE_SPACE_ORIGIN!;
    const request = (url: string, token: string) =>
      new Request(url, {
        headers: { Authorization: "Basic " + btoa("polaris:" + token) },
      });
    expect(
      checkDemoRequest(request("https://polaris.dpath.ai", password), env)
        ?.status,
    ).toBe(404);
    expect(
      checkDemoRequest(request("http://localhost", password), env)?.status,
    ).toBe(404);
    expect(checkDemoRequest(request(origin, password), vars)?.status).toBe(503);
    expect(checkDemoRequest(new Request(origin), env)?.status).toBe(401);
    expect(
      checkDemoRequest(request(origin, crypto.randomUUID()), env)?.status,
    ).toBe(401);
    expect(checkDemoRequest(request(origin, password), env)).toBeUndefined();
  },
);

it.each(["staging", "production"])(
  "can publish v2 versions in %s without touching v1",
  async (environment) => {
    const { uploadWorkerVersions } = await import(
      "../scripts/release/upload-worker-versions.mjs"
    );
    const { v2Order } = await import("../scripts/release/v2-config.mjs");
    const version = crypto.randomUUID();
    vi.stubEnv("POLARIS_TARGET", "v2");
    try {
      const run = vi.fn((args: string[]) => {
        expect(args).not.toContain("--env");
        expect(args[args.indexOf("--config") + 1]).toMatch(
          /^build-v2\/(workflows|server|ops)\/wrangler\.json$/,
        );
        if (args[1] === "upload") return "Version ID: " + version;
        if (args[0] === "deployments")
          return JSON.stringify({
            versions: [{ version_id: version, percentage: 100 }],
          });
        return "";
      });
      expect(Object.keys(uploadWorkerVersions(environment, true, run))).toEqual(
        v2Order,
      );
      expect(run).toHaveBeenCalledTimes(12);
    } finally {
      vi.unstubAllEnvs();
    }
  },
);

it("matches the remote D1 file import including trigger comments and detects a changed guard", () => {
  const db = new DatabaseSync(":memory:");
  const id = crypto.randomUUID();
  vi.stubEnv("POLARIS_V2_PRODUCTION_DATABASE_ID", id);
  try {
    const files = v2Journal();
    for (const name of files)
      db.exec(readFileSync("drizzle/v2/" + name, "utf8"));
    const schema = db
      .prepare(
        "SELECT type,name,sql FROM sqlite_schema WHERE sql IS NOT NULL AND name NOT GLOB 'sqlite_*' ORDER BY type,name",
      )
      .all();
    const check = () => pendingV2(id, files, schema, "production");
    expect(check()).toEqual([]);
    const guard = schema.find((row) => row.name === "share_visit");
    if (!guard) throw new Error("Missing visit guard");
    expect(guard.sql).toContain("-- Reuse");
    guard.sql = String(guard.sql).replace("NEW.kind='shareVisit'", "1=1");
    expect(check).toThrow(/schema/);
  } finally {
    vi.unstubAllEnvs();
    db.close();
  }
});

it("keeps the production sign-in separate from shared profiles", async () => {
  const { fixture } = await import("./mocks/care-space");
  const { db } = await fixture();
  const { privateLaunch, validInstallation } = await import(
    "../workers/web/env"
  );
  const { fixtureAuth } = await import("~/lib/v2/identity.server");
  const env = {
    ...v2Bindings("wrangler.v2.jsonc", "production").vars,
    DB: db,
    R2: {} as R2Bucket,
    V2_SESSION_SECRET: crypto.randomUUID(),
  } as import("../workers/web/env").WebEnv;
  expect(privateLaunch(env)).toBe(true);
  expect(await validInstallation(env)).toBe(false);
  expect(await validInstallation({ ...env, CARE_SPACE_MODE: "fixture" })).toBe(
    false,
  );
  expect(() =>
    fixtureAuth({ ...env, CARE_SPACE_MODE: "fixture" }, env.CARE_SPACE_ORIGIN!),
  ).toThrow();
});

it("upgrades 0061 with private history and erasure checks in both replay modes", async () => {
  const { unstable_splitSqlQuery } = await import("wrangler");
  const files = v2Journal();
  expect(files[62]).toBe("0062_timeline_labs_insights.sql");
  for (const split of [false, true]) {
    const db = new DatabaseSync(":memory:");
    try {
      for (const file of files.slice(0, 63)) {
        const sql = readFileSync(`drizzle/v2/${file}`, "utf8");
        for (const part of split ? unstable_splitSqlQuery(sql) : [sql])
          db.exec(part);
      }
      for (const table of [
        "clinical_lab_readings",
        "clinical_timeline_events",
        "clinical_trial_searches",
        "record_assistant_threads",
        "record_assistant_messages",
      ]) {
        expect(db.prepare(`select count(*) n from ${table}`).get()).toEqual({
          n: 0,
        });
        expect(
          db
            .prepare(
              "select sql from sqlite_schema where name='erased_case_residue'",
            )
            .get()?.sql,
        ).toContain(table);
      }
      expect(db.prepare("pragma foreign_key_check").all()).toEqual([]);
    } finally {
      db.close();
    }
  }
});
