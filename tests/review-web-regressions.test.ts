// @vitest-environment node

import { eq } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { sanitizeRedirectPath } from "../app/lib/auth/redirects";
import {
  account,
  deepSearchReports,
  documents,
  patientCaregivers,
  session,
  user,
} from "../app/lib/database/schema";
import { createTestContext } from "./utils/test-env";
import "./mocks/cloudflare-workers";

const origin = "http://localhost:5173";
function authRequest(
  path: string,
  body: Record<string, unknown>,
  cookie?: string,
) {
  return new Request(`${origin}/api/auth${path}`, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      origin,
      ...(cookie ? { cookie } : {}),
      "cf-connecting-ip": "198.51.100.99",
    },
    body: JSON.stringify(body),
  });
}

describe("account and authorization regressions against isolated test bindings", () => {
  let context: Awaited<ReturnType<typeof createTestContext>>;
  let auth: typeof import("../app/lib/auth/auth.server");
  let cookie: string;
  let actorId: string;
  beforeAll(async () => {
    vi.resetModules();
    context = await createTestContext();
    (globalThis as any).__CLOUDFLARE_ENV__ = context.env;
    (context.env as any).EMAIL = {
      send: vi.fn(async () => ({ messageId: "review-email" })),
    };
    auth = await import("../app/lib/auth/auth.server");
    const signup = await auth.serverAuth.handler(
      authRequest("/sign-up/email", {
        name: "Review actor",
        email: "review-web@example.com",
        password: "review-password-long-enough",
      }),
    );
    expect(signup.status).toBe(200);
    await context.db
      .update(user)
      .set({ emailVerified: true, role: "caregiver_support" })
      .where(eq(user.email, "review-web@example.com"));
    const actor = (
      await context.db.query.user.findFirst({
        where: eq(user.email, "review-web@example.com"),
      })
    )?.id;
    if (!actor) throw new Error("missing_actor");
    actorId = actor;
    const signin = await auth.serverAuth.handler(
      authRequest("/sign-in/email", {
        email: "review-web@example.com",
        password: "review-password-long-enough",
      }),
    );
    expect(signin.status).toBe(200);
    cookie = signin.headers.get("set-cookie")!;
  });
  afterAll(() => {
    context.dispose();
    delete (globalThis as any).__CLOUDFLARE_ENV__;
    vi.resetModules();
  });

  it("rejects arbitrary avatar metadata and preserves another patient’s object", async () => {
    const victimId = "review-victim";
    const victimKey = `documents/${victimId}/private-record.pdf`;
    const now = new Date();
    await context.db.insert(user).values({
      id: victimId,
      name: "Victim Patient",
      email: "review-victim@example.com",
      role: "patient",
      emailVerified: true,
      createdAt: now,
      updatedAt: now,
    });
    await context.db.insert(documents).values({
      id: "review-victim-document",
      patientId: victimId,
      title: "Clinical record",
      documentType: "pathology",
      sourceType: "upload",
      storageKey: victimKey,
      checksum: "review-victim-checksum",
      contentType: "application/pdf",
      sizeBytes: 23,
      uploadedAt: now,
      createdAt: now,
      updatedAt: now,
    });
    await context.db.insert(patientCaregivers).values({
      id: "review-view-relationship",
      patientId: victimId,
      caregiverId: actorId,
      status: "accepted",
      role: "view",
      accessLevel: "view",
      invitedAt: now,
      createdAt: now,
      updatedAt: now,
    });
    const { resolvePatientWorkspaceAccessForActor } = await import(
      "../app/lib/services/patient-workspace-access.server"
    );
    const access = await resolvePatientWorkspaceAccessForActor(
      actorId,
      victimId,
    );
    expect(access.capabilities["document.read"]).toBe(true);
    expect(access.capabilities["document.write"]).toBe(false);
    const { getPatientDocuments } = await import(
      "../app/lib/services/patient-dashboard.server"
    );
    expect((await getPatientDocuments(victimId))[0]?.storageKey).toBe(
      victimKey,
    );
    await context.env.R2.put(victimKey, "victim clinical content");
    const response = await auth.serverAuth.handler(
      authRequest("/update-user", { image: victimKey }, cookie),
    );
    expect(response.status).toBe(400);
    await context.db
      .update(user)
      .set({ image: victimKey })
      .where(eq(user.id, actorId));
    const { action } = await import("../app/routes/settings/account");
    const result = await action({
      request: new Request(`${origin}/settings/account`, {
        method: "POST",
        headers: { cookie, origin },
        body: new URLSearchParams({ intent: "delete-avatar" }),
      }),
      context: { cloudflare: { env: context.env } },
    } as any);
    expect(await context.env.R2.head(victimKey)).not.toBeNull();
    expect(result).toBeTruthy();
  });

  it("serves an owned avatar with a cache query", async () => {
    const key = `user-avatar/${actorId}.png`;
    await context.db
      .update(user)
      .set({ image: `${key}?v=123` })
      .where(eq(user.id, actorId));
    await context.env.R2.put(key, "avatar");
    const { loader } = await import("../app/routes/images");
    const response = await loader({
      request: new Request(`${origin}/images/${key}?v=123`, {
        headers: { cookie },
      }),
      params: { "*": key },
      context: { cloudflare: { env: context.env } },
    } as any);
    expect(response.status).toBe(200);
    expect(await context.env.R2.head(key)).not.toBeNull();
  });

  it("rejects slash-backslash external redirects", () => {
    const candidate = "/\\evil.example/steal";
    expect(sanitizeRedirectPath(candidate)).toBeNull();
  });

  it("purges saved report artifacts after relational deletion", async () => {
    const now = new Date();
    const patientId = "review-delete-patient";
    const key = "deep-search/review-delete-patient/report.pdf";
    await context.db.insert(user).values({
      id: patientId,
      name: "Purge Patient",
      email: "review-purge@example.com",
      role: "patient",
      emailVerified: true,
      createdAt: now,
      updatedAt: now,
    });
    await context.db.insert(deepSearchReports).values({
      id: "review-purge-report",
      patientId,
      userQuery: "query",
      status: "completed",
      pdfKey: key,
      createdAt: now,
      updatedAt: now,
    });
    await context.env.R2.put(key, "sensitive report PDF");
    const { deleteAccountR2Artifacts } = await import(
      "../app/lib/services/account-data-deletion.server"
    );
    await context.db.delete(user).where(eq(user.id, patientId));
    expect(
      await deleteAccountR2Artifacts({
        accountId: patientId,
        env: context.env,
        database: context.db,
      }),
    ).toEqual({ deletedObjectCount: 1 });
    expect(await context.env.R2.head(key)).toBeNull();
    expect(
      await context.db.query.deepSearchReports.findFirst({
        where: eq(deepSearchReports.id, "review-purge-report"),
      }),
    ).toBeUndefined();
  });

  it("preserves clinical objects when audit retention rejects deletion", async () => {
    const email = "review-resolution@example.com";
    const password = "review-resolution-password";
    expect(
      (
        await auth.serverAuth.handler(
          authRequest("/sign-up/email", {
            email,
            name: "Resolution Patient",
            password,
          }),
        )
      ).status,
    ).toBe(200);
    await context.db
      .update(user)
      .set({ emailVerified: true, role: "patient" })
      .where(eq(user.email, email));
    const patientId = (
      await context.db.query.user.findFirst({ where: eq(user.email, email) })
    )?.id;
    const signin = await auth.serverAuth.handler(
      authRequest("/sign-in/email", { email, password }),
    );
    if (!patientId) throw new Error("missing_patient");
    const patientCookie = signin.headers.get("set-cookie")!;
    const now = new Date();
    const key = `patients/${patientId}/source.pdf`;
    await context.db.insert(documents).values({
      id: "review-resolution-document",
      patientId,
      title: "Clinical record",
      documentType: "pathology",
      sourceType: "upload",
      storageKey: key,
      checksum: "review-checksum",
      contentType: "application/pdf",
      sizeBytes: 8,
      uploadedAt: now,
      createdAt: now,
      updatedAt: now,
    });
    await context.env.R2.put(key, "clinical data");
    await context.env.DB.prepare(
      "INSERT INTO patient_resolution_commands (id,patient_id,issue_id,actor_id,reviewer_authority,decision,evidence_references,source_revision,source_fingerprint,idempotency_key,command_hash,command_kind,created_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)",
    )
      .bind(
        "review-resolution",
        patientId,
        "issue",
        patientId,
        "patient-confirmed",
        "{}",
        "[]",
        1,
        "fingerprint",
        "request",
        "hash",
        "draft",
        Math.floor(Date.now() / 1000),
      )
      .run();
    const deletion = await auth.serverAuth.handler(
      authRequest("/delete-user", {}, patientCookie),
    );
    expect(deletion.status).toBe(409);
    expect(
      await auth.serverAuth.api.getSession({
        headers: new Headers({ cookie: patientCookie }),
      }),
    ).toBeTruthy();
    expect(
      await context.db.query.account.findFirst({
        where: eq(account.userId, patientId),
      }),
    ).toBeTruthy();
    expect(await context.env.R2.head(key)).not.toBeNull();
    expect(
      await context.db.query.user.findFirst({ where: eq(user.id, patientId) }),
    ).toBeTruthy();
    expect(
      await context.db.query.documents.findFirst({
        where: eq(documents.id, "review-resolution-document"),
      }),
    ).toBeTruthy();
  });

  it("prevents hard-deleting a proxy owner even after soft-deleting the proxy", async () => {
    const { createProxyPatient, softDeleteOwnedProxyPatients } = await import(
      "../app/lib/services/proxy-patient.server"
    );
    const proxyId = await createProxyPatient({
      caregiverId: actorId,
      name: "Review Proxy",
    });
    await softDeleteOwnedProxyPatients(actorId, "owner_deleted");
    expect(
      (await context.db.query.user.findFirst({ where: eq(user.id, proxyId) }))
        ?.banned,
    ).toBe(true);
    await expect(
      context.db.delete(user).where(eq(user.id, actorId)),
    ).rejects.toThrow();
  });

  it("rejects upload resolution and claims after proxy deletion", async () => {
    const { createProxyPatient, deleteProxyPatient } = await import(
      "../app/lib/services/proxy-patient.server"
    );
    const links = await import(
      "../app/lib/services/managed-patient-upload-link.server"
    );
    const proxyId = await createProxyPatient({
      caregiverId: actorId,
      name: "Deleted Upload Proxy",
    });
    const created = await links.createOrGetManagedPatientUploadLink({
      caregiverId: actorId,
      patientId: proxyId,
      env: context.env,
    });
    await deleteProxyPatient(actorId, proxyId);
    const resolved = await links.resolveManagedPatientUploadLinkToken(
      created.token,
    );
    expect(resolved).toBeNull();
    expect(
      await links.claimManagedPatientUploadLinkSubmission({
        linkId: created.id,
        patientId: proxyId,
        billingUserId: actorId,
        byteCount: 10,
      }),
    ).toBeNull();
  });

  it("allows invited caregiver signup and binds only after email verification", async () => {
    const { inviteCaregiver } = await import(
      "../app/lib/services/caregiver-access.server"
    );
    const email = "review-invited@example.com";
    const invitation = await inviteCaregiver({
      patientId: "review-victim",
      invitedBy: "review-victim",
      caregiverEmail: email,
    });
    expect(invitation.isNewCaregiver).toBe(true);
    expect(
      await context.db.query.user.findFirst({ where: eq(user.email, email) }),
    ).toBeUndefined();
    const signup = await auth.serverAuth.handler(
      authRequest("/sign-up/email", {
        name: "Invited Caregiver",
        email,
        password: "review-invite-password",
      }),
    );
    expect(signup.status).toBe(200);
    const invited = (await context.db.query.user.findFirst({
      where: eq(user.email, email),
    }))!;
    expect(
      await context.db.query.account.findFirst({
        where: eq(account.userId, invited.id),
      }),
    ).toBeTruthy();
    expect(
      await context.db.query.patientCaregivers.findFirst({
        where: eq(patientCaregivers.caregiverId, invited.id),
      }),
    ).toBeUndefined();
    await context.db
      .update(user)
      .set({ emailVerified: true, role: "caregiver_support" })
      .where(eq(user.id, invited.id));
    expect(
      await context.db.query.patientCaregivers.findFirst({
        where: eq(patientCaregivers.caregiverId, invited.id),
      }),
    ).toMatchObject({ status: "pending", role: "view" });
    const signin = await auth.serverAuth.handler(
      authRequest("/sign-in/email", {
        email,
        password: "review-invite-password",
      }),
    );
    expect(signin.status).toBe(200);
  });

  it("authorizes Manage caregivers through the shared Assistant policy", async () => {
    const patientId = "review-managed-patient";
    const now = new Date();
    await context.db.insert(user).values({
      id: patientId,
      name: "Managed Patient",
      email: "review-managed@example.com",
      role: "patient",
      emailVerified: true,
      createdAt: now,
      updatedAt: now,
    });
    await context.db.insert(patientCaregivers).values({
      id: "review-managed-relationship",
      patientId,
      caregiverId: actorId,
      status: "accepted",
      role: "manage",
      accessLevel: "edit",
      manageConfirmedAt: now,
      manageConfirmedBy: patientId,
      invitedAt: now,
      createdAt: now,
      updatedAt: now,
    });
    const { resolvePatientWorkspaceAccessForActor } = await import(
      "../app/lib/services/patient-workspace-access.server"
    );
    expect(
      (await resolvePatientWorkspaceAccessForActor(actorId, patientId))
        .capabilities["assistant.use"],
    ).toBe(true);
    const { action } = await import("../app/routes/api/chat");
    const result = await action({
      request: new Request(`${origin}/api/chat`, {
        method: "POST",
        headers: { cookie, "content-type": "application/json" },
        body: JSON.stringify({
          patientId,
          sessionId: "thread",
          messages: [
            {
              id: "m",
              role: "user",
              parts: [{ type: "text", text: "Please summarize my records" }],
            },
          ],
        }),
      }),
      context: { cloudflare: { env: context.env } },
    } as any);
    expect(result).toMatchObject({ init: { status: 404 } });
  });

  it("preserves reauthentication redirects for signed-in users", async () => {
    const old = new Date(Date.now() - 10 * 60_000);
    await context.db
      .update(session)
      .set({ createdAt: old, updatedAt: old })
      .where(eq(session.userId, actorId));
    const { action } = await import("../app/routes/settings/account");
    await expect(
      action({
        request: new Request(`${origin}/settings/account`, {
          method: "POST",
          headers: { cookie, origin },
          body: new URLSearchParams({ intent: "delete-account" }),
        }),
        context: { cloudflare: { env: context.env } },
      } as any),
    ).rejects.toMatchObject({ status: 302 });
    const { loader } = await import("../app/routes/auth/layout");
    await expect(
      loader({
        request: new Request(
          `${origin}/auth/sign-in?reason=reauth&redirectTo=/settings/account`,
          { headers: { cookie } },
        ),
      } as any),
    ).resolves.toBeNull();
    await context.db
      .update(session)
      .set({ createdAt: new Date(), updatedAt: new Date() })
      .where(eq(session.userId, actorId));
  });

  it("forwards a usable replacement session cookie after password change", async () => {
    const { action } = await import("../app/routes/settings/password");
    const result = (await action({
      request: new Request(`${origin}/settings/password`, {
        method: "POST",
        headers: { cookie, origin },
        body: new URLSearchParams({
          currentPassword: "review-password-long-enough",
          newPassword: "Review-new-password-123!",
          confirmPassword: "Review-new-password-123!",
        }),
      }),
    } as any)) as any;
    expect(result.data.status).toBe("success");
    expect(new Headers(result.init?.headers).has("set-cookie")).toBe(true);
    const replacement = new Headers(result.init?.headers).get("set-cookie")!;
    expect(
      await auth.serverAuth.api.getSession({
        headers: new Headers({ cookie: replacement }),
      }),
    ).toBeTruthy();
    expect(
      await auth.serverAuth.api.getSession({
        headers: new Headers({ cookie }),
      }),
    ).toBeNull();
  });
});
