// Seed a local service interruption before starting the Workers. There
// is deliberately no HTTP endpoint for manufacturing failed jobs.
import assert from "node:assert/strict";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { getPlatformProxy } from "wrangler";
import { creditFixture, runGuide } from "../../app/lib/v2/analysis.server.ts";
import { mutate } from "../../app/lib/v2/care.server.ts";
import {
  acceptUpload,
  completeIngestion,
} from "../../app/lib/v2/records.server.ts";
import { health, reconcileGuides } from "../../app/lib/v2/repair.server.ts";
import { v2Journal } from "../db/v2-migrations.mjs";
import { v2Bindings, validateV2Configs } from "../release/v2-config.mjs";
import { expiredRequest } from "./expired-request.mjs";
import { fixtureOrigin, localState } from "./local-state.mjs";

assert(process.env.POLARIS_V2_REHEARSAL);
assert(!(await fetch(fixtureOrigin).catch(() => null)));
validateV2Configs();
const { d1_databases, r2_buckets } = v2Bindings(
  "wrangler.v2.jsonc",
  "development",
);
const work = mkdtempSync(".wrangler/v2-seed-");
try {
  const configPath = work + "/wrangler.json";
  writeFileSync(
    configPath,
    JSON.stringify({
      name: "rehearsal-interruption",
      compatibility_date: "2026-08-27",
      d1_databases,
      r2_buckets,
    }),
  );
  const proxy = await getPlatformProxy({
    configPath,
    persist: { path: localState() + "/v3" },
    remoteBindings: false,
  });
  try {
    const { DB: db, R2: storage } = proxy.env;
    assert.equal(
      await db
        .prepare("SELECT version FROM care_space_identity")
        .first("version"),
      "polaris-v2",
    );
    assert.deepEqual(
      (
        await db.prepare("SELECT name FROM d1_migrations ORDER BY id").all()
      ).results.map((x) => x.name),
      v2Journal(),
    );
    assert.equal(
      await db.prepare("SELECT count(*) n FROM user").first("n"),
      0,
      "Use a new isolated rehearsal",
    );
    const ari = { id: "ari", session: crypto.randomUUID() };
    await db
      .prepare(
        "INSERT INTO user(id,name,email,emailVerified,createdAt,updatedAt) VALUES('ari','Ari','ari@example.test',1,unixepoch(),unixepoch())",
      )
      .run();
    await db
      .prepare("INSERT INTO care_cases(id,patient) VALUES('ari','ari')")
      .run();
    await db
      .prepare(
        "INSERT INTO session(id,userId,token,expiresAt,createdAt,updatedAt) VALUES(?,'ari',?,unixepoch()+120,0,0)",
      )
      .bind(ari.session, crypto.randomUUID())
      .run();
    try {
      const quote = "Private rehearsal excerpt.";
      const file = new File(
        ["Sample report on 2026-11-14. " + quote],
        "fixture.txt",
        { type: "text/plain" },
      );
      const { id: document } = await acceptUpload(
        db,
        storage,
        ari,
        "ari",
        "one",
        file,
      );
      await completeIngestion(db, storage, document);
      const { id: snapshot } = await mutate(db, ari, "ari", "accept", {
        kind: "review",
        document,
        revision: 1,
        date: "2026-11-14",
        quote,
      });
      await creditFixture(db, ari, "seed-interruption", "seed-interruption");
      const request = {
        kind: "guide",
        snapshot,
        price: 1,
        version: "simulation-v1",
        language: "en",
      };
      const purchase = (key) => mutate(db, ari, "ari", key, request);
      const { id: run, key } = await expiredRequest(db, purchase);
      assert.equal((await health(db)).expiredGuides, 1);
      await Promise.all([
        reconcileGuides(db),
        reconcileGuides(db),
        runGuide(db, run, storage),
      ]);
      assert.equal((await purchase(key)).id, run);
      assert.equal((await health(db)).unsettled, 0);
      assert.equal(
        await db.prepare("SELECT count(*) n FROM ai_artifacts").first("n"),
        0,
      );
      assert.equal(
        await db
          .prepare(
            "SELECT count(*) n FROM credit_ledger WHERE id=? AND payer='ari' AND amount=1 AND effect=?",
          )
          .bind("settle:" + run, "interrupted:" + run)
          .first("n"),
        1,
      );
      console.log(
        "Concurrent D1 expiry, delayed Workflow and lost receipt returned one simulated credit",
      );
      assert.equal(
        await db
          .prepare("SELECT count(*) n FROM recoverable_guides")
          .first("n"),
        1,
      );
      console.log("Seeded an interrupted synthetic guide on empty local D1");
    } finally {
      await db
        .prepare("DELETE FROM session WHERE id=?")
        .bind(ari.session)
        .run();
    }
  } finally {
    await proxy.dispose();
  }
} finally {
  rmSync(work, { recursive: true, force: true });
}
