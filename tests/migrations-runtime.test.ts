// @vitest-environment node
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { expect, it, vi } from "vitest";
import { getPlatformProxy, unstable_splitSqlQuery } from "wrangler";
import { addCredits } from "~/lib/services/credits.server";
import { replayMigrations } from "./utils/migration-runner";

it("replays migrations on local D1 and enforces ledger, snapshot, terminal and deletion contracts", async () => {
  const directory = await mkdtemp(join(tmpdir(), "polaris-local-d1-"));
  const configPath = join(directory, "wrangler.json");
  try {
    await writeFile(
      configPath,
      JSON.stringify({
        name: "polaris-db-contract",
        compatibility_date: "2026-06-01",
        d1_databases: [
          {
            binding: "DB",
            database_name: "contract-fixture",
            database_id: "00000000-0000-4000-8000-000000000001",
          },
        ],
      }),
    );
    const runtime = await getPlatformProxy<{ DB: D1Database }>({
      configPath,
      persist: false,
      remoteBindings: false,
      envFiles: [],
    });
    try {
      const db = runtime.env.DB;
      await replayMigrations(async (sql) => {
        for (const statement of unstable_splitSqlQuery(sql)) {
          await db.prepare(statement).run();
        }
      });
      expect(
        (await db.prepare("PRAGMA foreign_key_check").all()).results,
      ).toEqual([]);
      await db
        .prepare(
          "INSERT INTO user(id,name,email,emailVerified,role,image,createdAt,updatedAt) VALUES('patient','Example','local@example.test',1,'patient','user-avatar/patient.png',1,1)",
        )
        .run();
      vi.stubGlobal("__CLOUDFLARE_ENV__", runtime.env);
      await addCredits("patient", 10, "session-fixture");
      await addCredits("patient", 10, "session-fixture");
      expect(
        await db
          .prepare(
            "SELECT balance, lifetime_purchased FROM credit_balances WHERE user_id='patient'",
          )
          .first(),
      ).toEqual({ balance: 10, lifetime_purchased: 10 });
      await db
        .prepare(
          "INSERT INTO patient_profiles(patient_id,created_at,updated_at) VALUES('patient',1,1)",
        )
        .run();
      expect(
        await db
          .prepare(
            "SELECT revision,dirty FROM patient_snapshot_heads WHERE patient_id='patient'",
          )
          .first(),
      ).toEqual({ revision: 1, dirty: 1 });
      await db
        .prepare(
          "INSERT INTO llm_jobs(id,worker,job_type,patient_id,available_at,queued_at,created_at,updated_at) VALUES('job','ai','document_summary','patient',1,1,1,1)",
        )
        .run();
      await db
        .prepare("UPDATE llm_jobs SET terminal_outcome=? WHERE id='job'")
        .bind(JSON.stringify({ status: "failed" }))
        .run();
      await db.prepare("UPDATE llm_jobs SET attempt=42 WHERE id='job'").run();
      expect(
        await db
          .prepare("SELECT attempt FROM llm_jobs WHERE id='job'")
          .first("attempt"),
      ).toBe(0);
      await db.prepare("DELETE FROM user WHERE id='patient'").run();
      expect(
        await db
          .prepare(
            "SELECT artifact_key FROM artifact_deletion_items WHERE job_id='account:patient'",
          )
          .first("artifact_key"),
      ).toBe("user-avatar/patient.png");
      expect(
        (await db.prepare("PRAGMA foreign_key_check").all()).results,
      ).toEqual([]);
    } finally {
      vi.unstubAllGlobals();
      await runtime.dispose();
    }
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
}, 120000);
