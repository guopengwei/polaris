import { randomUUID } from "node:crypto";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { documents, user } from "~/lib/database/schema";
import { deleteAccountR2Artifacts } from "~/lib/services/account-data-deletion.server";
import { createTestContext } from "./utils/test-env";

describe("account R2 artifact deletion", () => {
  let context: Awaited<ReturnType<typeof createTestContext>>;

  beforeEach(async () => {
    context = await createTestContext();
  });

  afterEach(() => context.dispose());

  it("deletes managed avatar and medical binaries before DB deletion", async () => {
    const patientId = randomUUID();
    const documentId = randomUUID();
    const avatarKey = `user-avatar/${patientId}.png`;
    const documentKey = `patients/${patientId}/documents/${documentId}.pdf`;
    const now = new Date();

    await context.db.insert(user).values({
      id: patientId,
      name: "Deletion Patient",
      email: `${patientId}@example.com`,
      emailVerified: true,
      image: `${avatarKey}?v=1`,
      role: "patient",
      banned: false,
      banReason: null,
      banExpires: null,
      createdAt: now,
      updatedAt: now,
    });
    await context.db.insert(documents).values({
      id: documentId,
      patientId,
      title: "Report",
      documentType: "pathology",
      sourceType: "upload",
      storageKey: documentKey,
      checksum: "checksum",
      contentType: "application/pdf",
      sizeBytes: 10,
      language: "en",
      status: "ready",
      priority: "standard",
      version: 1,
      uploadedBy: patientId,
      uploadedAt: now,
      archivedAt: null,
      metadata: null,
      createdAt: now,
      updatedAt: now,
    });
    await context.env.R2.put(avatarKey, "avatar");
    await context.env.R2.put(documentKey, "medical document");

    await expect(
      deleteAccountR2Artifacts({
        accountId: patientId,
        env: context.env,
        database: context.db,
      }),
    ).resolves.toEqual({ deletedObjectCount: 2 });

    await expect(context.env.R2.head(avatarKey)).resolves.toBeNull();
    await expect(context.env.R2.head(documentKey)).resolves.toBeNull();
    expect(
      await context.db.query.user.findFirst({
        where: (fields, { eq }) => eq(fields.id, patientId),
      }),
    ).toBeTruthy();
  });
});
