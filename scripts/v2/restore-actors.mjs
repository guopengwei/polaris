// Disposable restore copies only. Use fresh identities so the drills
// never borrow authority or membership from a restored case.
export async function restoreActors(db, profiles) {
  const run = (sql, ...args) =>
    db
      .prepare(sql)
      .bind(...args)
      .run();
  const actors = [];
  for (const who of profiles) {
    const id = "test-" + who + "-" + crypto.randomUUID();
    const session = crypto.randomUUID();
    await run(
      "insert into user(id,email,name,emailVerified,createdAt,updatedAt) values(?,?,?,1,0,0)",
      id,
      id + "@example.test",
      id,
    );
    await run(
      "insert into session(id,userId,token,expiresAt,createdAt,updatedAt) values(?,?,?,unixepoch()+3600,0,0)",
      session,
      id,
      crypto.randomUUID(),
    );
    actors.push({ id, session });
  }
  return actors;
}
