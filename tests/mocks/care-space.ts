import initSqlJs from "sql.js";
import { cloneMigratedSqlite } from "../utils/migrated-sqlite";
import { SqlJsD1Database } from "../utils/test-env";

export async function fixture(database?: import("sql.js").Database) {
  const sqlite =
    database ?? (await cloneMigratedSqlite(await initSqlJs(), "drizzle/v2"));
  const db = new SqlJsD1Database(sqlite) as unknown as D1Database;
  function actor(id: string) {
    sqlite.run(
      "insert into user(id,email,name,emailVerified,createdAt,updatedAt) values(?,?,?,1,0,0)",
      [id, `${id}@example.test`, id],
    );
    sqlite.run(
      "insert into session(id,userId,token,expiresAt,createdAt,updatedAt) values(?,?,?,unixepoch()+3600,0,0)",
      [id, id, id],
    );
    return { id, session: id };
  }
  const mei = actor("mei");
  const lin = actor("lin");
  const kai = actor("kai");
  sqlite.run("insert into care_cases values('mei','mei'),('kai','kai')");
  const nora = actor("nora");
  const reviewer = actor("reviewer");
  sqlite.run("INSERT INTO credential_reviewers VALUES('reviewer')");
  return { db, sqlite, mei, lin, kai, nora, reviewer };
}

export async function confirmedManager(
  { db, mei, lin }: Awaited<ReturnType<typeof fixture>>,
  key = "helper",
) {
  const { mutate } = await import("~/lib/v2/care.server");
  const invite = await mutate(db, mei, "mei", key, {
    kind: "invite",
    scope: "manage",
    recipient: "lin@example.test",
  });
  const { id: grant } = await mutate(db, lin, "mei", key, {
    kind: "accept",
    invitation: invite.id,
  });
  await mutate(db, mei, "mei", key + "confirm", { kind: "confirm", grant });
  return grant;
}

export async function nurseAudience(
  db: D1Database,
  team: string,
  backup?: string,
) {
  const credential = async (grant: string) => {
    const id = await db
      .prepare("SELECT credential FROM covered_nurses WHERE grant_id=?")
      .bind(grant)
      .first<string>("credential");
    if (!id) throw new Error("Expected current coverage");
    return id;
  };
  return {
    team,
    teamCredential: await credential(team),
    ...(backup ? { backup, backupCredential: await credential(backup) } : {}),
  };
}

// Advance the fixture clock without rewriting a committed deadline.
export function passAcknowledgmentDeadline(sqlite: import("sql.js").Database) {
  const due = sqlite.exec(
    "SELECT max(due) FROM care_escalations WHERE state='open'",
  )[0]?.values[0]?.[0];
  if (typeof due !== "number") throw new Error("No open handoff");
  sqlite.create_function("unixepoch", () => due + 1);
}
