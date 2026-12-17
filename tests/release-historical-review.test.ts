// @vitest-environment node
import { DatabaseSync } from "node:sqlite";
import { expect, it } from "vitest";
import { drainQuery, pinnedDrainQuery } from "../scripts/release/cutover.mjs";
import { loadMigrations, replayMigrationFiles } from "./utils/migration-runner";

function seedReviews(db: DatabaseSync) {
  db.exec(`
    INSERT INTO user(id,name,email,emailVerified,role,createdAt,updatedAt)
      VALUES('admin','Test','admin@example.test',1,'admin',1,1);
    INSERT INTO release_sets(id,git_sha,lockfile_digest,migration_high_water_mark,manifest_digest,manifest_signature,created_at,updated_at)
      VALUES('old','old-sha','lock','0100','digest1','fixture',1,1),
            ('new','new-sha','lock','0100','digest2','fixture',1,1);
    INSERT INTO release_set_events(event_id,release_set_id,actor_id,event_type,activation_scope,revision,reason,occurred_at)
      VALUES('first','old','admin','activated','refresh_existing',1,'fixture',10);
    INSERT INTO release_set_events(event_id,release_set_id,previous_release_set_id,actor_id,event_type,activation_scope,revision,reason,occurred_at)
      VALUES('second','new','old','admin','activated','future_runs_only',2,'fixture',30);
  `);
  for (let i = 0; i < 40; ++i) {
    db.exec(`
      INSERT INTO user(id,name,email,emailVerified,role,createdAt,updatedAt)
        VALUES('p${i}','Test','p${i}@example.test',1,'patient',1,1);
      INSERT INTO patient_context_snapshots(id,patient_id,snapshot_level,input_hash,document_count,summary,generated_at,created_at,last_accessed_at)
        VALUES('s${i}','p${i}','patient','hash${i}',1,'synthetic',1,1,1);
      INSERT INTO case_refreshes(id,patient_id,trigger,actor_kind,billing_owner_id,snapshot_id,release_set_id,policy_version,status,idempotency_key,created_at,updated_at,initialized_revision)
        VALUES('r${i}','p${i}','operator','user','p${i}','s${i}','old','v','waiting_for_review','old${i}',20,20,1),
              ('n${i}','p${i}','operator','user','p${i}','s${i}','new','v','completed','new${i}',40,40,1);
    `);
    for (let j = 0; j < (i < 8 ? 5 : 4); ++j) {
      const id = `${i}-${j}`;
      const state = [
        "review_required",
        "blocked",
        "completed",
        "failed",
        "review_required",
      ][j];
      db.exec(`
        INSERT INTO case_refresh_items(id,refresh_id,sequence,work_type,admission_weight,status,created_at,updated_at)
          VALUES('a${id}','r${i}',${j},'f${j}',1,'${state}',20,20),
                ('b${id}','n${i}',${j},'f${j}',1,'completed',40,40);
        INSERT INTO patient_analysis_state(id,patient_id,report_family,currentness,refresh_id,refresh_item_id,snapshot_id,release_set_id,updated_at)
          VALUES('state${id}','p${i}','f${j}','current','n${i}','b${id}','s${i}','new',40);
      `);
    }
    if (i < 17) {
      db.exec(`
        INSERT INTO clinical_review_tasks(id,patient_id,refresh_id,refresh_item_id,kind,status,input_fingerprint,policy_version,created_at,updated_at)
          VALUES('task${i}','p${i}','r${i}','a${i}-0','missing_condition_evidence','${i % 2 ? "open" : "claimed"}','input${i}','v',20,20);
      `);
    }
  }
}

it("preserves superseded reviews and verifies the original activation after 0104", async () => {
  const db = new DatabaseSync(":memory:");
  try {
    const migrations = await loadMigrations();
    await replayMigrationFiles((sql) => db.exec(sql), migrations.slice(0, 104));
    seedReviews(db);
    const untouched = () => [
      db.prepare("SELECT * FROM clinical_review_tasks ORDER BY id").all(),
      db.prepare("SELECT * FROM patient_analysis_state ORDER BY id").all(),
      db.prepare("SELECT * FROM case_refresh_items ORDER BY id").all(),
      db
        .prepare(
          "SELECT id,status,revision,updated_at FROM case_refreshes ORDER BY id",
        )
        .all(),
      db.prepare("SELECT * FROM release_activations").all(),
    ];
    const before = untouched();
    expect(db.prepare(drainQuery).get()).toMatchObject({
      historicalReviews: 40,
      unsafeRefreshes: 0,
    });
    const repair = migrations[104]?.sql;
    if (!repair) throw new Error("Missing migration 0104");
    for (const change of [
      "DELETE FROM patient_analysis_state WHERE id='state0-4'",
      "UPDATE case_refresh_items SET status='running' WHERE id='a1-0'",
      "UPDATE case_refreshes SET initialized_revision=0 WHERE id='r1'",
      "UPDATE case_refreshes SET created_at=10 WHERE id='r1'",
      "UPDATE case_refreshes SET created_at=19 WHERE id='n2'",
      "UPDATE patient_analysis_state SET refresh_item_id='b1-1' WHERE id='state0-1'",
      "UPDATE release_sets SET status='prepared' WHERE id='old'",
      "INSERT INTO release_set_events(event_id,release_set_id,actor_id,event_type,revision,reason,occurred_at) VALUES('duplicate','old','admin','activated',1,'fixture',10)",
    ]) {
      db.exec("SAVEPOINT change");
      db.exec(change);
      expect(
        db.prepare(drainQuery).get()?.unsafeRefreshes,
        change,
      ).toBeGreaterThan(0);
      expect(() => db.exec(repair), change).toThrow("NOT NULL");
      db.exec("ROLLBACK TO change; RELEASE change");
    }
    await replayMigrationFiles((sql) => db.exec(sql), migrations.slice(104));
    expect(untouched()).toEqual(before);
    expect(db.prepare(pinnedDrainQuery).get()).toMatchObject({
      historicalReviews: 40,
      unsafeRefreshes: 0,
      activationRevision: 2,
    });
    expect(
      db
        .prepare(
          "SELECT activation_revision, count(*) AS n FROM case_refreshes GROUP BY activation_revision ORDER BY activation_revision",
        )
        .all(),
    ).toEqual([
      { activation_revision: 1, n: 40 },
      { activation_revision: 2, n: 40 },
    ]);
    expect(db.prepare("PRAGMA foreign_key_check").all()).toEqual([]);
    db.exec("UPDATE case_refreshes SET activation_revision=2 WHERE id='r0'");
    expect(db.prepare(pinnedDrainQuery).get()).toMatchObject({
      unsafeRefreshes: 1,
    });
  } finally {
    db.close();
  }
});

it("accepts only uniquely pinned, fully superseded rollback-era reviews", async () => {
  const db = new DatabaseSync(":memory:");
  try {
    const migrations = await loadMigrations();
    await replayMigrationFiles((sql) => db.exec(sql), migrations.slice(0, 104));
    seedReviews(db);
    await replayMigrationFiles((sql) => db.exec(sql), migrations.slice(104));
    db.exec(`
      INSERT INTO release_sets(id,git_sha,lockfile_digest,migration_high_water_mark,manifest_digest,manifest_signature,created_at,updated_at)
        VALUES('c','third-sha','lock','0104','digest3','fixture',1,1);
      INSERT INTO release_set_events(event_id,release_set_id,previous_release_set_id,actor_id,event_type,activation_scope,revision,reason,occurred_at)
        VALUES('rollback','old','new','admin','rolled_back','future_runs_only',3,'fixture',50);
      UPDATE case_refreshes SET created_at=60, activation_revision=3 WHERE id='r0';
      INSERT INTO release_set_events(event_id,release_set_id,previous_release_set_id,actor_id,event_type,activation_scope,revision,reason,occurred_at)
        VALUES('third','c','old','admin','activated','future_runs_only',4,'fixture',70);
      UPDATE case_refreshes SET created_at=80, release_set_id='c', activation_revision=4 WHERE id='n0';
      UPDATE patient_analysis_state SET release_set_id='c' WHERE refresh_id='n0';
    `);
    expect(db.prepare(pinnedDrainQuery).get()).toMatchObject({
      historicalReviews: 40,
      unsafeRefreshes: 0,
      activationRevision: 4,
    });
    for (const change of [
      "UPDATE case_refreshes SET activation_revision=1 WHERE id='r0'",
      "UPDATE case_refresh_items SET status='running' WHERE id='a0-0'",
      "DELETE FROM patient_analysis_state WHERE id='state0-4'",
      "INSERT INTO release_set_events(event_id,release_set_id,actor_id,event_type,revision,reason,occurred_at) VALUES('collision','old','admin','rolled_back',3,'fixture',51)",
    ]) {
      db.exec("SAVEPOINT variation");
      db.exec(change);
      expect(db.prepare(pinnedDrainQuery).get()?.unsafeRefreshes, change).toBe(
        1,
      );
      db.exec("ROLLBACK TO variation; RELEASE variation;");
    }
  } finally {
    db.close();
  }
});
