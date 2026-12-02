// Local workerd scheduling and memory smoke. All provider responses are synthetic.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createHash, randomUUID } from "node:crypto";
import { mkdtempSync, readdirSync, readFileSync, rmSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { setTimeout as sleep } from "node:timers/promises";

const mode = process.argv[2] ?? "staggered";
assert(
  ["staggered", "burst", "large"].includes(mode),
  "Choose staggered, burst or large",
);
const require = createRequire(import.meta.url);
const wrangler = require.resolve("wrangler");
const {
  Miniflare,
  convertV4MiniflareOptions,
  Response: RuntimeResponse,
} = createRequire(wrangler)("miniflare");
const dir = mkdtempSync(join(tmpdir(), "polaris-document-runtime-"));
const calls = { transcription: 0, structured: 0, uploadedBytes: 0 };
const provider = async (request) => {
  const url = new URL(request.url);
  assert.equal(url.hostname, "generativelanguage.googleapis.com");
  const command = request.headers.get("x-goog-upload-command");
  if (command === "start")
    return new RuntimeResponse("{}", {
      headers: { "x-goog-upload-url": url.origin + "/fixture-upload" },
    });
  if (url.pathname === "/fixture-upload") {
    calls.uploadedBytes += (await request.arrayBuffer()).byteLength;
    const final = command.includes("finalize");
    return new RuntimeResponse(
      JSON.stringify({
        file: {
          name: "files/fixture",
          uri: url.origin + "/v1beta/files/fixture",
          state: "ACTIVE",
        },
      }),
      { headers: { "x-goog-upload-status": final ? "final" : "active" } },
    );
  }
  if (request.method === "DELETE") return new RuntimeResponse("{}");
  assert(url.pathname.endsWith(":generateContent"));
  const transcription = url.pathname.includes("flash");
  if (transcription && ++calls.transcription === 1 && mode === "staggered")
    await sleep(180000);
  if (!transcription) calls.structured++;
  const content = transcription
    ? "POLARIS_SUMMARY: Synthetic report.\nDiagnosis: Anemia\nDocument Type: Lab report"
    : JSON.stringify({ entities: { diagnoses: ["Anemia"] } });
  return new RuntimeResponse(
    JSON.stringify({
      candidates: [
        {
          content: { parts: [{ text: content }], role: "model" },
          finishReason: "STOP",
        },
      ],
    }),
    { headers: { "content-type": "application/json" } },
  );
};

async function initializeDatabase(db, patient) {
  const sqlite = new DatabaseSync(":memory:");
  try {
    for (const f of readdirSync("drizzle")
      .filter((f) => f.endsWith(".sql"))
      .sort())
      sqlite.exec(readFileSync(join("drizzle", f), "utf8"));
    const ddl = sqlite
      .prepare(`SELECT sql FROM sqlite_master WHERE sql IS NOT NULL AND name NOT LIKE 'sqlite_%'
   ORDER BY CASE type WHEN 'table' THEN 0 WHEN 'index' THEN 1 ELSE 2 END,rowid`)
      .all();
    for (const { sql } of ddl) await db.prepare(sql).run();
  } finally {
    sqlite.close();
  }
  await db
    .prepare(
      "INSERT INTO user(id,name,email,role,emailVerified,createdAt,updatedAt) VALUES(?,'Synthetic','synthetic@example.test','patient',1,unixepoch(),unixepoch())",
    )
    .bind(patient)
    .run();
}

async function admit(env, patient) {
  const doc = randomUUID();
  const job = randomUUID();
  const key = `documents/${patient}/${doc}`;
  const body =
    mode === "large"
      ? Buffer.alloc(50 * 1024 * 1024)
      : Buffer.from("synthetic-" + doc);
  const sha = createHash("sha256").update(body).digest("hex");
  await env.R2.put(key, body);
  await env.DB.prepare(`INSERT INTO documents(id,patient_id,title,storage_key,checksum,content_type,size_bytes,uploaded_at,created_at,updated_at)
 VALUES(?,?,'Synthetic',?,?,'image/jpeg',?,unixepoch(),unixepoch(),unixepoch())`)
    .bind(doc, patient, key, sha, body.length)
    .run();
  const accepted = Date.now();
  await env.DB.prepare(`INSERT INTO document_processing_jobs(id,document_id,patient_id,job_type,status,queued_at,updated_at,execution_engine,deadline_at)
 VALUES(?,?,?,'ingest','queued',unixepoch(),unixepoch(),'workflow',?)`)
    .bind(job, doc, patient, accepted + 720000)
    .run();
  await env.DB.prepare(`INSERT INTO job_payment_records(id,user_id,service_type,job_id,payment_status,created_at,updated_at)
 VALUES(?,?,'document_ingestion',?,'free_admin',unixepoch(),unixepoch())`)
    .bind(randomUUID(), patient, job)
    .run();
  const id = `document-${job}-g1`;
  await env.DOCUMENT_WORKFLOW.createBatch([
    { id, params: { jobId: job, generation: 1 } },
  ]);
  return { job, accepted, id };
}

async function waitForReady(env, receipt) {
  const until = Date.now() + 240000;
  while (Date.now() < until) {
    const job = await env.DB.prepare(
      "SELECT status,first_work_at FROM document_processing_jobs WHERE id=?",
    )
      .bind(receipt.job)
      .first();
    if (job.status === "completed")
      return {
        startMs: job.first_work_at - receipt.accepted,
        observedReadyAt: Date.now(),
      };
    assert(
      ["queued", "processing"].includes(job.status),
      `Unexpected terminal status: ${job.status}`,
    );
    const state = await (await env.DOCUMENT_WORKFLOW.get(receipt.id)).status();
    assert(
      !["terminated", "errored"].includes(state.status),
      `Unexpected instance status: ${state.status}`,
    );
    await sleep(250);
  }
  throw Error("Timed out waiting for a synthetic document");
}

let runtime;
try {
  execFileSync(
    process.execPath,
    [
      wrangler,
      "deploy",
      "--dry-run",
      "--config",
      "wrangler.doc.jsonc",
      "--env",
      "staging",
      "--outdir",
      dir,
    ],
    { stdio: "pipe" },
  );
  runtime = new Miniflare(
    convertV4MiniflareOptions({
      name: "doc",
      script: readFileSync(join(dir, "entrypoint.js"), "utf8"),
      modules: true,
      // The workerd binary bundled with the pinned Wrangler supports August 27.
      compatibilityDate: "2026-08-27",
      compatibilityFlags: [
        "nodejs_compat",
        "nodejs_compat_populate_process_env",
      ],
      d1Databases: ["DB"],
      r2Buckets: ["R2"],
      kvNamespaces: ["APP_KV"],
      queueProducers: ["AI_QUEUE", "CASE_REFRESH_QUEUE", "DOCUMENT_QUEUE"],
      workflows: {
        DOCUMENT_WORKFLOW: {
          name: "synthetic-document",
          className: "DocumentIngestionWorkflow",
        },
      },
      bindings: {
        GEMINI_API_KEY: "synthetic",
        GENAI_PROVIDER_MODE: "google",
        PHI_AI_PROCESSING_APPROVED: "true",
        ENVIRONMENT: "development",
        DOC_WORKFLOW_CAPACITY: mode === "burst" ? "5" : "2",
      },
      outboundService: provider,
      cf: false,
    }),
  );
  const env = await runtime.getBindings("doc");
  const patient = randomUUID();
  await initializeDatabase(env.DB, patient);
  const first = await admit(env, patient);
  if (mode === "staggered") await sleep(9000);
  const count = mode === "burst" ? 5 : mode === "staggered" ? 2 : 1;
  const receipts = [
    first,
    ...(await Promise.all(
      Array.from({ length: count - 1 }, () => admit(env, patient)),
    )),
  ];
  const results = await Promise.all(receipts.map((r) => waitForReady(env, r)));
  if (mode === "staggered")
    assert(results[1].observedReadyAt < results[0].observedReadyAt);
  if (mode === "large") assert.equal(calls.uploadedBytes, 50 * 1024 * 1024);
  assert.equal(calls.transcription, count);
  assert.equal(calls.structured, count);
  assert(results.every((r) => r.startMs >= 0 && r.startMs < 15000));
  console.log(
    JSON.stringify({
      mode,
      records: results.map((r, i) => ({
        startMs: r.startMs,
        observedReadyMs: r.observedReadyAt - receipts[i].accepted,
      })),
      calls,
    }),
  );
} finally {
  await runtime?.dispose();
  rmSync(dir, { recursive: true, force: true });
}
