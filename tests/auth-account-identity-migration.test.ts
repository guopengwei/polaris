// @vitest-environment node
import { readFile } from "node:fs/promises";
import { describe, expect, it, vi } from "vitest";
import "./mocks/cloudflare-workers";
import { createTestContext } from "./utils/test-env";

vi.mock("~/lib/services/email-sender.server", () => ({
  sendVerificationEmail: vi.fn(async () => ({ success: true })),
}));

async function rehearse(
  db: Awaited<ReturnType<typeof createTestContext>>["sqlite"],
  direction: "upgrade" | "rollback",
) {
  const script = await readFile(
    new URL(
      `./fixtures/auth-account-identity/${direction}.sql`,
      import.meta.url,
    ),
    "utf8",
  );
  // SQLite transaction boundaries mirror an atomic, offline migration rehearsal.
  db.exec("BEGIN");
  try {
    db.exec(script);
    db.exec("COMMIT");
  } catch (error) {
    db.exec("ROLLBACK");
    throw error;
  }
}

function accounts(db: D1Database) {
  return db
    .prepare("SELECT * FROM account ORDER BY id")
    .all()
    .then((rows) => rows.results);
}

async function social(
  db: D1Database,
  rowId: string,
  owner: string,
  issuer: string | null,
  subject: string,
) {
  await db
    .prepare(`INSERT INTO account (id, userId, providerId, accountId, issuer, accessToken, refreshToken, idToken, accessTokenExpiresAt, refreshTokenExpiresAt, scope, createdAt, updatedAt)
    VALUES (?, ?, 'google', ?, ?, 'synthetic-access', 'synthetic-refresh', 'synthetic-id-token', 1, 2, 'profile', 3, 4)`)
    .bind(rowId, owner, subject, issuer)
    .run();
}

async function owners(db: D1Database) {
  const result = await db
    .prepare("SELECT id FROM user ORDER BY id LIMIT 2")
    .all<{ id: string }>();
  if (result.results.length !== 2)
    throw new Error("expected two seeded owners");
  return result.results.map((row) => row.id) as [string, string];
}

describe("account identity migration on a disposable migrated database", () => {
  it("upgrades a legacy database while retaining both unique account keys", async () => {
    const context = await createTestContext();
    try {
      const before = await accounts(context.env.DB);
      context.sqlite.exec("DROP INDEX account_providerId_accountId_uidx");
      const migration = await readFile(
        new URL(
          "../drizzle/0095_auth_provider_account_identity.sql",
          import.meta.url,
        ),
        "utf8",
      );
      context.sqlite.exec(migration);
      expect(await accounts(context.env.DB)).toEqual(before);
      const indexes = await context.env.DB.prepare(
        "SELECT name FROM pragma_index_list('account') WHERE [unique] = 1",
      ).all();
      expect(indexes.results).toEqual(
        expect.arrayContaining([
          { name: "account_issuer_accountId_uidx" },
          { name: "account_providerId_accountId_uidx" },
        ]),
      );
    } finally {
      context.dispose();
    }
  });

  it("stores a new Google login under both rolling-release account keys", async () => {
    const context = await createTestContext();
    vi.stubGlobal("__CLOUDFLARE_ENV__", context.env);
    vi.resetModules();
    try {
      const { serverAuth } = await import("~/lib/auth/auth.server");
      const { internalAdapter } = await serverAuth.$context;
      const verified = await internalAdapter.createOAuthUser(
        {
          name: "Synthetic Google user",
          email: "google@example.test",
          emailVerified: true,
        },
        { providerId: "google", accountId: "verified-synthetic-subject" },
      );
      const account = await context.env.DB.prepare(
        "SELECT issuer, providerId, accountId, userId FROM account WHERE id=?",
      )
        .bind(verified.account.id)
        .first();
      expect(account).toEqual({
        issuer: "https://accounts.google.com",
        providerId: "google",
        accountId: "verified-synthetic-subject",
        userId: verified.user.id,
      });
      expect(
        (
          await internalAdapter.findAccountByKey({
            providerId: "google",
            accountId: "verified-synthetic-subject",
          })
        )?.userId,
      ).toBe(verified.user.id);
    } finally {
      context.dispose();
      vi.unstubAllGlobals();
      vi.resetModules();
    }
  });

  it.each([true, false])(
    "rejects a duplicate provider key atomically (same owner %s)",
    async (sameOwner) => {
      const context = await createTestContext();
      const db = context.env.DB;
      try {
        context.sqlite.exec("DROP INDEX account_providerId_accountId_uidx");
        const [a, b] = await owners(db);
        await social(
          db,
          "old-a",
          a,
          "https://accounts.google.com",
          "same-subject",
        );
        await social(
          db,
          "old-b",
          sameOwner ? a : b,
          "https://other-issuer.example",
          "same-subject",
        );
        const before = await accounts(db);
        await expect(rehearse(context.sqlite, "upgrade")).rejects.toThrow(
          /unique/i,
        );
        expect(await accounts(db)).toEqual(before);
        expect(
          await db
            .prepare(
              "SELECT COUNT(*) FROM pragma_table_info('account') WHERE name='issuer' AND [notnull]=1",
            )
            .first("COUNT(*)"),
        ).toBe(1);
      } finally {
        context.dispose();
      }
    },
  );

  it("preserves identity and credentials across upgrade and rollback, including accounts created after cutover", async () => {
    const context = await createTestContext();
    const db = context.env.DB;
    vi.stubGlobal("__CLOUDFLARE_ENV__", context.env);
    vi.resetModules();
    try {
      const [a, b] = await owners(db);
      // The same subject is valid at two distinct providers with different owners.
      const credential = await db
        .prepare(
          "SELECT accountId FROM account WHERE providerId='credential' AND userId=?",
        )
        .bind(a)
        .first<string>("accountId");
      if (!credential) throw new Error("expected seeded credential");
      await social(
        db,
        "existing-google",
        b,
        "https://accounts.google.com",
        credential,
      );
      const before = await accounts(db);
      await rehearse(context.sqlite, "upgrade");
      expect(await accounts(db)).toEqual(before);
      await expect(
        social(db, "duplicate", a, null, credential),
      ).rejects.toThrow(/unique/i);
      await social(db, "new-google", a, null, "new-subject");
      const { serverAuth } = await import("~/lib/auth/auth.server");
      const { internalAdapter } = await serverAuth.$context;
      // Supply both independently verified dimensions so the same contract exercises
      // the issuer key on 1.7.1 and the provider key on 1.7.7.
      const googleKey = {
        providerId: "google",
        issuer: "https://accounts.google.com",
        accountId: credential,
      };
      const credentialKey = {
        providerId: "credential",
        issuer: "local:credential",
        accountId: credential,
      };
      expect((await internalAdapter.findAccountByKey(googleKey))?.userId).toBe(
        b,
      );
      expect(
        (await internalAdapter.findAccountByKey(credentialKey))?.userId,
      ).toBe(a);
      const login = () =>
        serverAuth.api.signInEmail({
          body: { email: "john@example.com", password: "user@9900" },
          asResponse: true,
        });
      const signedIn = await login();
      expect(signedIn.status).toBe(200);
      const headers = new Headers({
        cookie: signedIn.headers.get("set-cookie") ?? "",
      });
      const owner = await db
        .prepare("SELECT id FROM user WHERE email='john@example.com'")
        .first<string>("id");
      expect((await serverAuth.api.getSession({ headers }))?.user.id).toBe(
        owner,
      );
      const registration = await serverAuth.api.signUpEmail({
        body: {
          name: "New fixture",
          email: "fresh@example.test",
          password: "local-test-password",
        },
      });
      const created = await db
        .prepare("SELECT * FROM account WHERE userId=?")
        .bind(registration.user.id)
        .first();
      expect(created).toMatchObject({
        userId: registration.user.id,
        accountId: registration.user.id,
        providerId: "credential",
      });
      expect(created?.issuer).toBe("local:credential");
      // Exercise the historical rollback fixture against a writer that omitted issuer.
      await db
        .prepare("UPDATE account SET issuer=NULL WHERE id=?")
        .bind(created?.id)
        .run();
      await rehearse(context.sqlite, "rollback");
      const after = await accounts(db);
      for (const row of before) expect(after).toContainEqual(row);
      expect(after).toContainEqual({ ...created, issuer: "local:credential" });
      expect(after.find((row) => row.id === "new-google")).toMatchObject({
        userId: a,
        accountId: "new-subject",
        issuer: "https://accounts.google.com",
      });
      expect(
        (await db.prepare("PRAGMA foreign_key_check").all()).results,
      ).toEqual([]);
      expect((await serverAuth.api.getSession({ headers }))?.user.id).toBe(
        owner,
      );
      // Mark verified locally in lieu of sending verification email.
      await db
        .prepare("UPDATE user SET emailVerified=1 WHERE id=?")
        .bind(registration.user.id)
        .run();
      expect(
        (
          await serverAuth.api.signInEmail({
            body: {
              email: "fresh@example.test",
              password: "local-test-password",
            },
          })
        ).user.id,
      ).toBe(registration.user.id);
    } finally {
      context.dispose();
      vi.unstubAllGlobals();
      vi.resetModules();
    }
  });

  it("keeps an unresolved issuer or credential owner mismatch out of the cutover", async () => {
    const context = await createTestContext();
    const db = context.env.DB;
    try {
      const [owner] = await owners(db);
      await social(
        db,
        "unexpected",
        owner,
        "https://unrecognized.example",
        "unmatched",
      );
      const before = await accounts(db);
      await expect(rehearse(context.sqlite, "upgrade")).rejects.toThrow(
        /check/i,
      );
      expect(await accounts(db)).toEqual(before);
      await db.prepare("DELETE FROM account WHERE id='unexpected'").run();
      await db
        .prepare(
          "UPDATE account SET accountId='other-owner' WHERE userId=? AND providerId='credential'",
        )
        .bind(owner)
        .run();
      await expect(rehearse(context.sqlite, "upgrade")).rejects.toThrow(
        /check/i,
      );
    } finally {
      context.dispose();
    }
  });

  it("rolls back the rollback attempt when a new provider has no approved issuer", async () => {
    const context = await createTestContext();
    const db = context.env.DB;
    try {
      const [owner] = await owners(db);
      await rehearse(context.sqlite, "upgrade");
      await social(db, "unknown", owner, null, "unmapped");
      await db
        .prepare("UPDATE account SET providerId='unknown' WHERE id='unknown'")
        .run();
      const before = await accounts(db);
      await expect(rehearse(context.sqlite, "rollback")).rejects.toThrow(
        /check/i,
      );
      expect(await accounts(db)).toEqual(before);
    } finally {
      context.dispose();
    }
  });
});
