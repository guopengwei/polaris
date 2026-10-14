import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { patientCaregivers, user } from "~/lib/database/schema";
import { uploadRecoveredReport } from "~/lib/services/document-recovery.server";
import { uploadPatientDocument } from "~/lib/services/document-storage.server";
import { action as upload } from "~/routes/api/documents";
import { action as recover } from "~/routes/api/documents.recovered-reports";
import { createTestContext } from "./utils/test-env";

const actor = vi.hoisted(() => ({
  id: "caregiver",
  role: "caregiver_support",
}));
vi.mock("~/middlewares/auth-guard", () => ({
  requireUser: vi.fn(async () => ({ user: actor })),
}));
vi.mock("~/lib/i18n/server", () => ({
  resolveRequestLanguage: vi.fn(async () => ({ language: "en" })),
}));
vi.mock("~/lib/i18n/effective-language.server", () => ({
  resolveEffectiveAiLanguageResolution: vi.fn(async () => ({ language: "en" })),
}));
vi.mock("~/lib/i18n/language-observability.server", () => ({
  recordAiLanguageResolution: vi.fn(),
}));
vi.mock("~/lib/services/document-storage.server", () => ({
  uploadPatientDocument: vi.fn(async () => ({
    documentId: "document",
    warnings: [],
  })),
}));
vi.mock("~/lib/services/document-recovery.server", () => ({
  DocumentRecoveryUploadError: class extends Error {},
  uploadRecoveredReport: vi.fn(async () => ({
    documentId: "document",
    batchId: "batch",
    warnings: [],
  })),
}));
const runtime = globalThis as typeof globalThis & { __CLOUDFLARE_ENV__?: Env };
let context: Awaited<ReturnType<typeof createTestContext>>;
beforeEach(async () => {
  context = await createTestContext({ seed: false });
  runtime.__CLOUDFLARE_ENV__ = context.env;
  Object.assign(context.env, { CAREGIVER_MANAGE_CAPABILITIES_V1: "true" });
  vi.clearAllMocks();
});
afterEach(() => {
  context.dispose();
  delete runtime.__CLOUDFLARE_ENV__;
});
for (const [name, action, storage, field] of [
  ["document", upload, uploadPatientDocument, "file"],
  ["recovered report", recover, uploadRecoveredReport, "pages"],
] as const) {
  it.each([
    "self",
    "proxy",
    "manage",
    "view",
    "unconfirmed",
    "revoked",
    "unrelated",
  ])(
    `${name} enforces %s access and preserves billing ownership`,
    async (kind) => {
      const now = new Date();
      actor.id = kind === "self" ? "patient" : "caregiver";
      actor.role = kind === "self" ? "patient" : "caregiver_support";
      await context.db.insert(user).values({
        id: "caregiver",
        name: "Caregiver",
        email: "caregiver@example.test",
        role: "caregiver_support",
        emailVerified: true,
        createdAt: now,
        updatedAt: now,
      });
      await context.db.insert(user).values({
        id: "patient",
        name: "Patient",
        email: "patient@example.test",
        role: "patient",
        emailVerified: true,
        isProxy: kind === "proxy",
        proxyOwnerId: kind === "proxy" ? "caregiver" : null,
        createdAt: now,
        updatedAt: now,
      });
      if (["manage", "view", "unconfirmed", "revoked"].includes(kind))
        await context.db.insert(patientCaregivers).values({
          id: "grant",
          patientId: "patient",
          caregiverId: "caregiver",
          status: kind === "revoked" ? "revoked" : "accepted",
          role: kind === "view" ? "view" : "manage",
          accessLevel: kind === "view" ? "view" : "edit",
          manageConfirmedAt: kind === "manage" ? now : null,
          manageConfirmedBy: kind === "manage" ? "patient" : null,
          invitedAt: now,
          acceptedAt: now,
          createdAt: now,
          updatedAt: now,
        });
      const form = new FormData();
      form.append("patientId", "patient");
      form.append(
        field,
        new File(["fixture"], field === "pages" ? "page.jpg" : "report.pdf", {
          type: field === "pages" ? "image/jpeg" : "application/pdf",
        }),
      );
      const request = {
        method: "POST",
        url: "https://polaris.test/upload",
        headers: new Headers(),
        formData: async () => form,
      } as Request;
      const operation = action({
        request,
        params: {},
        context: { cloudflare: { env: context.env } },
      } as never);
      if (["self", "proxy", "manage"].includes(kind)) {
        await operation;
        expect(storage).toHaveBeenCalledWith(
          expect.objectContaining({
            patientId: "patient",
            actorId: actor.id,
            billingUserId: kind === "self" ? "patient" : "caregiver",
          }),
        );
      } else {
        await expect(operation).rejects.toBeInstanceOf(Response);
        expect(storage).not.toHaveBeenCalled();
      }
    },
  );
}
