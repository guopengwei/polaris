// @vitest-environment node
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { build } from "vite";
import { afterEach, expect, it } from "vitest";
import {
  clientArchitectureGuard,
  inspect,
} from "../scripts/quality/check-architecture.mjs";

const roots: string[] = [];
const baseline = {
  authorities: {},
  pureModules: {},
  exceptions: [],
  clientDenied: ["\\.server\\.ts$"],
};
function fixture(files: Record<string, string>) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "polaris-arch-"));
  roots.push(root);
  const sources = {
    "tsconfig.json": JSON.stringify({
      compilerOptions: { target: "es2022", moduleResolution: "bundler" },
    }),
    "config/architecture.json": JSON.stringify(baseline),
    ...files,
  };
  for (const [name, text] of Object.entries(sources)) {
    fs.mkdirSync(path.dirname(path.join(root, name)), { recursive: true });
    fs.writeFileSync(path.join(root, name), text);
  }
  return root;
}
afterEach(() => {
  for (const root of roots.splice(0))
    fs.rmSync(root, { recursive: true, force: true });
});

it("considers registered test-named routes and distinguishes mixed, dynamic and generated imports", () => {
  const root = fixture({
    "app/routes.ts": 'route("notifications", "routes/notifications.test.ts")',
    "app/routes/notifications.test.ts":
      'import {type T, x} from "../a"; import type {Route} from "./+types/notifications"; export const loader=()=> import("../b"); import(path);',
    "app/no.test.ts": 'console.log("ignored test")',
    "app/a.ts": "export const x=1; export type T=number;",
    "app/b.ts": "export {}",
  });
  const { data, unknown, errors } = inspect(root, baseline);
  expect(errors).toEqual([]);
  expect(data.sources.has("app/no.test.ts")).toBe(false);
  expect(
    data.graph
      .filter((edge) => edge.to === "app/a.ts")
      .map((edge) => edge.kind)
      .sort(),
  ).toEqual(["type", "value"]);
  expect(data.graph).toContainEqual(
    expect.objectContaining({ category: "generated/type", kind: "type" }),
  );
  expect(data.graph).toContainEqual(
    expect.objectContaining({ to: "app/b.ts", kind: "dynamic" }),
  );
  expect(unknown).toContainEqual(
    expect.objectContaining({ reason: "nonliteral module specifier" }),
  );
});

it("rejects an exchanged cyclic edge even when the cycle count is the same", () => {
  const root = fixture({
    "app/a.ts": 'import "./b";',
    "app/b.ts": 'import("./a");',
    "app/c.ts": "export {}",
  });
  const { exceptions } = inspect(root, baseline);
  const catalog = {
    ...baseline,
    exceptions: [
      {
        rule: "cycle",
        owner: "test",
        reason: "fixture",
        exit: "fixture",
        sites: exceptions.map((e) => e.site),
      },
    ],
  };
  expect(inspect(root, catalog).errors).toEqual([]);
  fs.writeFileSync(path.join(root, "app/a.ts"), 'import "./c";');
  fs.writeFileSync(path.join(root, "app/c.ts"), 'import("./a");');
  expect(inspect(root, catalog).errors).toContain(
    "new cycle:app/a.ts -> app/c.ts [value]",
  );
});

it("blocks supported D1 calls and SQL control without flagging comments, non-database batches or SQL values", () => {
  const root = fixture({
    "workers/test.ts": `
    declare class D1Database {batch(jobs: unknown[]): void; exec(s:string): void; }
    declare class DrizzleD1Database { transaction(fn:()=>void):void; run(query:unknown):void; }
    declare const db:D1Database; declare const orm:DrizzleD1Database;
    db.batch([]); db["batch"]([]);
    const {batch: send}=db; send([]);
    const alias = db.batch.bind(db); alias([]);
    orm.transaction(()=>{});
    const tx=orm["transaction"]; tx(()=>{});
    const sqlText="BEGIN IMMEDIATE"; db.exec(sqlText);
    db.exec("SELECT 1; COMMIT;");
    orm.run(sql\`ROLLBACK\`);
    const other={batch(){}}; other.batch();
    // db.batch([]); COMMIT;
    db.exec("SELECT 'BEGIN; COMMIT;'"); db.exec("-- BEGIN;\\nSELECT 1");
    db.exec(readDynamicText());
  `,
  });
  const { errors, unknown } = inspect(root, baseline);
  expect(errors.filter((x) => x.endsWith("d1: batch"))).toHaveLength(4);
  expect(errors.filter((x) => x.endsWith("d1: transaction"))).toHaveLength(2);
  expect(
    errors.filter((x) => x.endsWith("d1: SQL transaction control")),
  ).toHaveLength(3);
  expect(errors).toHaveLength(9);
  expect(unknown).toContainEqual(
    expect.objectContaining({ reason: "nonliteral SQL argument" }),
  );
});

it("requires exact console sites and their DEV guard, isolates CLI output, and enforces pure/schema owners", () => {
  const root = fixture({
    "app/policy.ts": "export const policy=1",
    "app/button.ts":
      'export function Button() { if (import.meta.env.DEV && flag) console.error("expected child") }',
    "app/sink.ts": "export function emit(msg:string) { console.info(msg) }",
    "scripts/tool.mjs": 'console.log("CLI output")',
    "app/lib/database/schema.ts": "export const table=1",
    "app/lib/database/other-schema.ts": 'import {table} from "./schema";',
  });
  const { exceptions } = inspect(root, baseline);
  expect(exceptions.map((e) => e.rule).sort()).toEqual([
    "console",
    "devConsole",
    "schema",
  ]);
  const catalog = {
    ...baseline,
    pureModules: { "app/policy.ts": [] },
    exceptions: exceptions.map((e) => ({
      ...e,
      owner: "fixture",
      reason: "fixture",
      exit: "fixture",
      sites: [e.site],
    })),
  };
  expect(inspect(root, catalog).errors).toEqual([]);
  fs.writeFileSync(
    path.join(root, "app/button.ts"),
    'export function Button() { console.error("expected child") }',
  );
  fs.appendFileSync(path.join(root, "app/sink.ts"), '\nconsole.warn("new");');
  fs.appendFileSync(path.join(root, "app/policy.ts"), '\nimport "react";');
  const result = inspect(root, catalog).errors.join("\n");
  expect(result).toContain("new console:app/button.ts");
  expect(result).toContain("new console:app/sink.ts");
  expect(result).toContain("unapproved contract dependency react");
});

it("checks emitted browser code after server-only loader exports are removed", async () => {
  const root = fixture({
    "app/db.server.ts": "export const secret=()=>42",
    "app/route.ts":
      'import {secret} from "./db.server"; export const loader=()=>secret(); export default function Page(){return "safe"}',
    "app/entry.ts": 'export {default} from "./route"',
  });
  async function bundle() {
    return build({
      root,
      configFile: false,
      logLevel: "silent",
      plugins: [clientArchitectureGuard(root)],
      build: {
        write: false,
        lib: {
          entry: path.join(root, "app/entry.ts"),
          formats: ["es"],
          fileName: "app",
        },
      },
    });
  }
  await expect(bundle()).resolves.toBeDefined();
  fs.writeFileSync(
    path.join(root, "app/route.ts"),
    'import {secret} from "./db.server"; export default function Page(){ return secret() }',
  );
  await expect(bundle()).rejects.toThrow(
    "Server modules in browser chunks: app/db.server.ts",
  );
});

it("allows historical grant display and rejects using the grant to infer viewer permission", () => {
  const file = "app/projection.ts";
  const resolver = "app/access.ts";
  const root = fixture({
    [resolver]: "export {};",
    [file]:
      "export function project(access) {return {grantLabel:access.relationship.role === 'manage' ? 'manage' : 'view', capabilities:access.capabilities};}",
  });
  const catalog = {
    ...baseline,
    authorities: {
      patientWorkspaceAccess: {
        module: resolver,
        retired: [],
        projections: { [file]: ["project"] },
      },
    },
  };
  expect(inspect(root, catalog).errors).toEqual([]);
  fs.writeFileSync(
    path.join(root, file),
    'export function project(access) {return {effectiveAccess:access.relationship.role === "manage" ? "manage" : "view"};}',
  );
  expect(inspect(root, catalog).errors).toContain(
    "derived permission in app/projection.ts:project",
  );
  fs.writeFileSync(
    path.join(root, file),
    "export function project(access) {return hasCaregiverManagePermission(access.relationship);}",
  );
  expect(inspect(root, catalog).errors).toContain(
    "derived permission in app/projection.ts:project",
  );
});

it("blocks untyped D1 writes in JavaScript recovery scripts, including aliases", () => {
  const root = fixture({
    "scripts/v2/recover.mjs": `
 export async function recover({DB:db,ANALYSIS_WORKFLOW:worker}) {
   await db.batch([]);
   const send=db["batch"].bind(db);
   await send([]);
   const {transaction:tx}=db;
   await tx(()=>{});
   await db.prepare("BEGIN IMMEDIATE").run();
   await db.exec("SELECT 1; COMMIT");
   await db.prepare("SELECT 'COMMIT'").first();
   await worker.createBatch([]);
   const other={batch(){}}; other.batch();
 }
 `,
    "scripts/db/upgrade.mjs": `export function apply(db){return db["batch"]([])}`,
  });
  for (const onlyD1 of [false, true]) {
    const { errors } = inspect(root, baseline, { onlyD1 });
    expect(errors.filter((e) => e.endsWith("d1: batch"))).toHaveLength(3);
    expect(errors.filter((e) => e.endsWith("d1: transaction"))).toHaveLength(1);
    expect(
      errors.filter((e) => e.endsWith("d1: SQL transaction control")),
    ).toHaveLength(2);
    expect(errors).toHaveLength(6);
  }
});
