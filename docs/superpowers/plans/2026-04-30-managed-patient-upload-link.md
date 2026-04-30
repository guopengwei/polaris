# Managed Patient Upload Link Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build reusable, revocable public upload links that let managed patients upload documents without signing in after accepting the required agreement once per link.

**Architecture:** Add a Drizzle-backed `patient_document_upload_links` model and a server service that owns token generation, token hashing, AES-GCM token recovery, consent acceptance, revocation, and public-token resolution. Reuse the existing `uploadPatientDocument` pipeline by extending it with source metadata, then layer authenticated caregiver API/actions and a public upload route/API on top. The UI reuses `DocumentUploadPanel` with a custom endpoint, disabled/agreement gating, and no document detail links.

**Tech Stack:** React Router 7 route modules, Cloudflare Workers bindings, D1 via Drizzle ORM, R2 document storage, Vitest/jsdom, shadcn UI primitives, lucide-react icons, existing Polaris i18n dictionaries.

---

## File Structure

- Modify `app/lib/database/schema.ts`: add `patientDocumentUploadLinks` table and indexes.
- Create `drizzle/0023_add_patient_document_upload_links.sql`: D1 migration for the new table.
- Modify `drizzle/meta/_journal.json`: add migration journal entry.
- Create `drizzle/meta/0023_snapshot.json`: snapshot file required by `tests/drizzle-meta.test.ts`.
- Create `app/lib/services/managed-patient-upload-link.server.ts`: token crypto and link lifecycle service.
- Modify `app/lib/services/document-storage.server.ts`: allow public-link source metadata to be saved with uploaded documents and queue payload metadata.
- Create `app/routes/api/managed-patient-upload-links.ts`: authenticated caregiver create/revoke API.
- Create `app/routes/api/managed-patient-upload-links.$token.documents.ts`: public upload API for bearer-token links.
- Create `app/routes/upload.managed-patient.$token.tsx`: public upload page.
- Modify `app/routes.ts`: add public page and API routes.
- Modify `app/routes/dashboard/managed-patients.$proxyPatientId/documents.tsx`: load link state and render the caregiver control.
- Create `app/components/caregiver/proxy/patient-upload-link-card.tsx`: caregiver create/copy/revoke UI.
- Modify `app/components/documents/document-upload-panel.tsx`: custom endpoint, hidden field provider, disabled state, public-mode feature copy.
- Modify `app/lib/i18n/locales/en.ts`: English fallback copy for caregiver link controls and public upload agreement/page.
- Add tests:
  - `tests/managed-patient-upload-link.server.test.ts`
  - `tests/api.managed-patient-upload-links.test.ts`
  - `tests/api.managed-patient-upload-link-documents.test.ts`
  - `tests/managed-patient-upload-public-route.test.tsx`
  - Extend `tests/document-upload-panel.test.tsx`
  - Extend `tests/routes-config.test.ts`

---

### Task 1: Database Model And Migration

**Files:**
- Modify: `app/lib/database/schema.ts`
- Create: `drizzle/0023_add_patient_document_upload_links.sql`
- Modify: `drizzle/meta/_journal.json`
- Create: `drizzle/meta/0023_snapshot.json`
- Test: `tests/drizzle-meta.test.ts`

- [ ] **Step 1: Write the failing schema/migration test**

Add this test case to `tests/drizzle-meta.test.ts`:

```ts
it("creates the patient document upload link table", () => {
  const migration = readFileSync(
    "drizzle/0023_add_patient_document_upload_links.sql",
    "utf8",
  );

  expect(migration).toContain("CREATE TABLE `patient_document_upload_links`");
  expect(migration).toContain("`token_hash` text NOT NULL");
  expect(migration).toContain(
    "patient_document_upload_links_token_hash_unique",
  );
  expect(migration).toContain(
    "patient_document_upload_links_active_patient_unique",
  );
});
```

- [ ] **Step 2: Run test to verify it fails**

Run:

```bash
pnpm test -- tests/drizzle-meta.test.ts
```

Expected: FAIL because `drizzle/0023_add_patient_document_upload_links.sql` does not exist.

- [ ] **Step 3: Add Drizzle schema**

Add this table after `documentAnnotations` in `app/lib/database/schema.ts`:

```ts
export const patientDocumentUploadLinks = sqliteTable(
  "patient_document_upload_links",
  {
    id: text("id").primaryKey(),
    patientId: text("patient_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    caregiverId: text("caregiver_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    tokenHash: text("token_hash").notNull(),
    tokenCiphertext: text("token_ciphertext").notNull(),
    tokenHint: text("token_hint").notNull(),
    status: text("status", { enum: ["active", "revoked"] })
      .notNull()
      .default("active"),
    agreementVersion: text("agreement_version"),
    agreementAcceptedAt: integer("agreement_accepted_at", {
      mode: "timestamp",
    }),
    agreementAcceptedIp: text("agreement_accepted_ip"),
    agreementAcceptedUserAgent: text("agreement_accepted_user_agent"),
    lastUsedAt: integer("last_used_at", { mode: "timestamp" }),
    revokedAt: integer("revoked_at", { mode: "timestamp" }),
    revokedBy: text("revoked_by").references(() => user.id, {
      onDelete: "set null",
    }),
    createdAt: integer("created_at", { mode: "timestamp" }).notNull(),
    updatedAt: integer("updated_at", { mode: "timestamp" }).notNull(),
  },
  (table) => [
    uniqueIndex("patient_document_upload_links_token_hash_unique").on(
      table.tokenHash,
    ),
    uniqueIndex("patient_document_upload_links_active_patient_unique")
      .on(table.patientId)
      .where(sql`${table.status} = 'active'`),
    index("patient_document_upload_links_patient_idx").on(table.patientId),
    index("patient_document_upload_links_caregiver_idx").on(table.caregiverId),
    index("patient_document_upload_links_status_idx").on(table.status),
  ],
);
```

- [ ] **Step 4: Add SQL migration**

Create `drizzle/0023_add_patient_document_upload_links.sql`:

```sql
CREATE TABLE `patient_document_upload_links` (
  `id` text PRIMARY KEY NOT NULL,
  `patient_id` text NOT NULL,
  `caregiver_id` text NOT NULL,
  `token_hash` text NOT NULL,
  `token_ciphertext` text NOT NULL,
  `token_hint` text NOT NULL,
  `status` text DEFAULT 'active' NOT NULL,
  `agreement_version` text,
  `agreement_accepted_at` integer,
  `agreement_accepted_ip` text,
  `agreement_accepted_user_agent` text,
  `last_used_at` integer,
  `revoked_at` integer,
  `revoked_by` text,
  `created_at` integer NOT NULL,
  `updated_at` integer NOT NULL,
  FOREIGN KEY (`patient_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade,
  FOREIGN KEY (`caregiver_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade,
  FOREIGN KEY (`revoked_by`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE set null
);
--> statement-breakpoint
CREATE UNIQUE INDEX `patient_document_upload_links_token_hash_unique` ON `patient_document_upload_links` (`token_hash`);
--> statement-breakpoint
CREATE UNIQUE INDEX `patient_document_upload_links_active_patient_unique` ON `patient_document_upload_links` (`patient_id`) WHERE `status` = 'active';
--> statement-breakpoint
CREATE INDEX `patient_document_upload_links_patient_idx` ON `patient_document_upload_links` (`patient_id`);
--> statement-breakpoint
CREATE INDEX `patient_document_upload_links_caregiver_idx` ON `patient_document_upload_links` (`caregiver_id`);
--> statement-breakpoint
CREATE INDEX `patient_document_upload_links_status_idx` ON `patient_document_upload_links` (`status`);
```

- [ ] **Step 5: Update Drizzle metadata**

Append this entry to `drizzle/meta/_journal.json`:

```json
{
  "idx": 23,
  "version": "6",
  "when": 1777564800000,
  "tag": "0023_add_patient_document_upload_links",
  "breakpoints": true
}
```

Copy the latest snapshot so the existing snapshot-existence test passes:

```bash
cp drizzle/meta/0022_snapshot.json drizzle/meta/0023_snapshot.json
```

- [ ] **Step 6: Run test to verify it passes**

Run:

```bash
pnpm test -- tests/drizzle-meta.test.ts
```

Expected: PASS.

- [ ] **Step 7: Commit**

Run:

```bash
git add app/lib/database/schema.ts drizzle/0023_add_patient_document_upload_links.sql drizzle/meta/_journal.json drizzle/meta/0023_snapshot.json tests/drizzle-meta.test.ts
git commit -m "feat: add managed patient upload link schema"
```

---

### Task 2: Upload Link Service

**Files:**
- Create: `app/lib/services/managed-patient-upload-link.server.ts`
- Test: `tests/managed-patient-upload-link.server.test.ts`

- [ ] **Step 1: Write failing service tests**

Create `tests/managed-patient-upload-link.server.test.ts`:

```ts
import { randomUUID } from "node:crypto";
import type { Env } from "@workers/shared/bindings";
import { eq } from "drizzle-orm";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { CAREGIVER_ROLE_VALUES } from "~/lib/constants/roles";
import {
  patientDocumentUploadLinks,
  patientProfiles,
  user,
} from "~/lib/database/schema";
import {
  acceptManagedPatientUploadLinkAgreement,
  createOrGetManagedPatientUploadLink,
  getManagedPatientUploadLinkForCaregiver,
  resolveManagedPatientUploadLinkToken,
  revokeManagedPatientUploadLink,
  UPLOAD_LINK_AGREEMENT_VERSION,
} from "~/lib/services/managed-patient-upload-link.server";
import { createTestContext } from "./utils/test-env";

describe("managed patient upload link service", () => {
  let context: Awaited<ReturnType<typeof createTestContext>>;
  const runtime = globalThis as typeof globalThis & {
    __CLOUDFLARE_ENV__?: Env;
  };

  beforeAll(async () => {
    context = await createTestContext();
    runtime.__CLOUDFLARE_ENV__ = context.env;
  });

  afterAll(() => {
    context?.dispose();
    delete runtime.__CLOUDFLARE_ENV__;
  });

  beforeEach(async () => {
    await context.db.delete(patientDocumentUploadLinks).run();
    await context.db.delete(patientProfiles).run();
    await context.db.delete(user).run();
  });

  async function seedCaregiverAndProxy() {
    const caregiverId = randomUUID();
    const proxyPatientId = randomUUID();
    const now = new Date();
    await context.db.insert(user).values([
      {
        id: caregiverId,
        email: `${caregiverId}@example.com`,
        name: "Caregiver",
        emailVerified: true,
        image: null,
        role: CAREGIVER_ROLE_VALUES[0],
        preferredLanguage: "en",
        isProxy: false,
        isProfessional: false,
        professionalGrantedBy: null,
        professionalGrantedAt: null,
        proxyOwnerId: null,
        banned: false,
        banReason: null,
        banExpires: null,
        createdAt: now,
        updatedAt: now,
      },
      {
        id: proxyPatientId,
        email: `proxy-${proxyPatientId}@proxy.polaris.internal`,
        name: "Proxy Patient",
        emailVerified: false,
        image: null,
        role: "patient",
        preferredLanguage: "es",
        isProxy: true,
        isProfessional: false,
        professionalGrantedBy: null,
        professionalGrantedAt: null,
        proxyOwnerId: caregiverId,
        banned: false,
        banReason: null,
        banExpires: null,
        createdAt: now,
        updatedAt: now,
      },
    ]);
    await context.db.insert(patientProfiles).values({
      patientId: proxyPatientId,
      preferredName: "Proxy Patient",
      preferredLanguage: "es",
      dateOfBirth: null,
      primaryDiagnosis: null,
      diagnosisStage: null,
      careFacility: null,
      oncologyLead: null,
      metadata: null,
      createdAt: now,
      updatedAt: now,
    });
    return { caregiverId, proxyPatientId };
  }

  it("creates a reusable active link without storing the token in plaintext", async () => {
    const { caregiverId, proxyPatientId } = await seedCaregiverAndProxy();

    const created = await createOrGetManagedPatientUploadLink({
      caregiverId,
      patientId: proxyPatientId,
      env: context.env,
    });
    const repeated = await createOrGetManagedPatientUploadLink({
      caregiverId,
      patientId: proxyPatientId,
      env: context.env,
    });

    expect(created.id).toBe(repeated.id);
    expect(created.token).toBe(repeated.token);
    expect(created.token.length).toBeGreaterThanOrEqual(43);

    const rows = await context.db
      .select()
      .from(patientDocumentUploadLinks)
      .where(eq(patientDocumentUploadLinks.id, created.id));
    expect(rows).toHaveLength(1);
    expect(rows[0]?.tokenHash).not.toBe(created.token);
    expect(rows[0]?.tokenCiphertext).not.toContain(created.token);
  });

  it("resolves active tokens and records agreement once", async () => {
    const { caregiverId, proxyPatientId } = await seedCaregiverAndProxy();
    const created = await createOrGetManagedPatientUploadLink({
      caregiverId,
      patientId: proxyPatientId,
      env: context.env,
    });

    const resolvedBefore = await resolveManagedPatientUploadLinkToken(
      created.token,
    );
    expect(resolvedBefore?.patient.id).toBe(proxyPatientId);
    expect(resolvedBefore?.caregiverId).toBe(caregiverId);
    expect(resolvedBefore?.agreementAccepted).toBe(false);
    expect(resolvedBefore?.language).toBe("es");

    await acceptManagedPatientUploadLinkAgreement({
      linkId: created.id,
      ipAddress: "203.0.113.10",
      userAgent: "vitest",
    });

    const resolvedAfter = await resolveManagedPatientUploadLinkToken(
      created.token,
    );
    expect(resolvedAfter?.agreementAccepted).toBe(true);
    expect(resolvedAfter?.agreementVersion).toBe(
      UPLOAD_LINK_AGREEMENT_VERSION,
    );
  });

  it("revokes active links and prevents future token resolution", async () => {
    const { caregiverId, proxyPatientId } = await seedCaregiverAndProxy();
    const created = await createOrGetManagedPatientUploadLink({
      caregiverId,
      patientId: proxyPatientId,
      env: context.env,
    });

    await revokeManagedPatientUploadLink({
      caregiverId,
      patientId: proxyPatientId,
      linkId: created.id,
    });

    await expect(
      getManagedPatientUploadLinkForCaregiver({
        caregiverId,
        patientId: proxyPatientId,
        env: context.env,
      }),
    ).resolves.toMatchObject({ status: "revoked" });
    await expect(
      resolveManagedPatientUploadLinkToken(created.token),
    ).resolves.toBeNull();
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run:

```bash
pnpm test -- tests/managed-patient-upload-link.server.test.ts
```

Expected: FAIL because the service file and schema export do not exist.

- [ ] **Step 3: Implement service**

Create `app/lib/services/managed-patient-upload-link.server.ts` with these exported names and behavior:

```ts
import type { Env } from "@workers/shared/bindings";
import { and, desc, eq } from "drizzle-orm";
import {
  DEFAULT_LANGUAGE,
  isLanguageCode,
  type LanguageCode,
} from "~/lib/i18n/config";
import { sha256Hex } from "~/lib/crypto/hash";
import { db } from "~/lib/database/db.server";
import {
  patientDocumentUploadLinks,
  patientProfiles,
  user,
} from "~/lib/database/schema";

export const UPLOAD_LINK_AGREEMENT_VERSION = "patient-upload-link-v1";

export type CaregiverUploadLinkView = {
  id: string;
  patientId: string;
  status: "active" | "revoked";
  url: string | null;
  tokenHint: string;
  agreementAcceptedAt: Date | null;
  lastUsedAt: Date | null;
  revokedAt: Date | null;
  createdAt: Date;
};

export type ResolvedUploadLink = {
  id: string;
  patient: typeof user.$inferSelect;
  caregiverId: string;
  billingUserId: string;
  agreementAccepted: boolean;
  agreementVersion: string | null;
  agreementAcceptedAt: Date | null;
  language: LanguageCode;
};
```

Implement:

```ts
export async function createOrGetManagedPatientUploadLink(input: {
  caregiverId: string;
  patientId: string;
  env: Env;
}): Promise<CaregiverUploadLinkView & { token: string }> {
  const active = await findLatestLink(input.caregiverId, input.patientId, true);
  if (active) {
    const token = await decryptToken(active.tokenCiphertext, input.env);
    return { ...toCaregiverView(active, buildUploadUrl(token)), token };
  }

  const token = generateBearerToken();
  const tokenHash = await hashToken(token);
  const tokenCiphertext = await encryptToken(token, input.env);
  const now = new Date();
  const [created] = await db
    .insert(patientDocumentUploadLinks)
    .values({
      id: crypto.randomUUID(),
      patientId: input.patientId,
      caregiverId: input.caregiverId,
      tokenHash,
      tokenCiphertext,
      tokenHint: token.slice(-8),
      status: "active",
      agreementVersion: null,
      agreementAcceptedAt: null,
      agreementAcceptedIp: null,
      agreementAcceptedUserAgent: null,
      lastUsedAt: null,
      revokedAt: null,
      revokedBy: null,
      createdAt: now,
      updatedAt: now,
    })
    .returning();

  if (!created) throw new Error("upload_link_create_failed");
  return { ...toCaregiverView(created, buildUploadUrl(token)), token };
}
```

Also implement:

- `getManagedPatientUploadLinkForCaregiver({ caregiverId, patientId, env, origin? })`
  - returns latest link for patient/caregiver.
  - if active, decrypts token and returns `url`.
  - if revoked, returns `url: null`.
- `revokeManagedPatientUploadLink({ caregiverId, patientId, linkId })`
  - updates only matching active link to `status: "revoked"`, sets `revokedAt`, `revokedBy`, `updatedAt`.
- `resolveManagedPatientUploadLinkToken(token)`
  - hashes token, finds active link, joins patient row and profile, returns `null` if missing/revoked.
  - returns language from `patient.preferredLanguage`, then profile language, then `DEFAULT_LANGUAGE`.
- `acceptManagedPatientUploadLinkAgreement({ linkId, ipAddress, userAgent })`
  - only updates if `agreementAcceptedAt IS NULL`; sets version, IP, user agent, `updatedAt`.
- `markManagedPatientUploadLinkUsed(linkId)`
  - sets `lastUsedAt` and `updatedAt`.
- token helpers:
  - `generateBearerToken()` uses 32 random bytes and base64url.
  - `hashToken(token)` returns `sha256Hex("managed-patient-upload-link:" + token)`.
  - `encryptToken`/`decryptToken` use AES-GCM with key derived from `BETTER_AUTH_SECRET`.
  - ciphertext is JSON like `{"v":1,"n":"...","c":"..."}`.

- [ ] **Step 4: Run service test to verify it passes**

Run:

```bash
pnpm test -- tests/managed-patient-upload-link.server.test.ts
```

Expected: PASS.

- [ ] **Step 5: Commit**

Run:

```bash
git add app/lib/services/managed-patient-upload-link.server.ts tests/managed-patient-upload-link.server.test.ts
git commit -m "feat: manage patient upload links"
```

---

### Task 3: Extend Document Upload Metadata

**Files:**
- Modify: `app/lib/services/document-storage.server.ts`
- Test: `tests/document-storage.server.test.ts`

- [ ] **Step 1: Write failing metadata test**

Add this test to `tests/document-storage.server.test.ts` near existing `uploadPatientDocument` coverage:

```ts
it("persists public upload link metadata on uploaded documents", async () => {
  const result = await uploadPatientDocument({
    patientId,
    billingUserId: caregiverId,
    actorId: caregiverId,
    userRole: "caregiver_support",
    env: context.env,
    file: new File(["%PDF-1.4\n"], "scan.pdf", {
      type: "application/pdf",
    }),
    title: "scan.pdf",
    documentType: "application/pdf",
    sourceType: "patient_upload_link",
    sourceMetadata: {
      uploadLinkId: "link-1",
      agreementVersion: "patient-upload-link-v1",
      agreementAcceptedAt: "2026-04-30T00:00:00.000Z",
    },
  });

  const document = await context.db.query.documents.findFirst({
    where: (table, { eq }) => eq(table.id, result.documentId),
  });
  expect(document?.sourceType).toBe("patient_upload_link");
  expect(JSON.parse(document?.metadata ?? "{}")).toMatchObject({
    originalFileName: "scan.pdf",
    uploadLinkId: "link-1",
    agreementVersion: "patient-upload-link-v1",
    agreementAcceptedAt: "2026-04-30T00:00:00.000Z",
  });
});
```

Use existing test helpers in that file for `patientId`, `caregiverId`, and `context`. If those names differ, use the local seed helpers already present in the file.

- [ ] **Step 2: Run test to verify it fails**

Run:

```bash
pnpm test -- tests/document-storage.server.test.ts -t "persists public upload link metadata"
```

Expected: FAIL because `sourceType` and `sourceMetadata` are not accepted yet.

- [ ] **Step 3: Extend upload options**

In `app/lib/services/document-storage.server.ts`, extend `UploadPatientDocumentOptions`:

```ts
  sourceType?: "upload" | "patient_upload_link";
  sourceMetadata?: Record<string, unknown>;
```

Destructure the new options in `uploadPatientDocument`, resolve:

```ts
  const resolvedSourceType = sourceType ?? "upload";
  const resolvedSourceMetadata = sourceMetadata ?? {};
```

Set document insert values:

```ts
sourceType: resolvedSourceType,
metadata: JSON.stringify({
  originalFileName: file.name,
  sanitizedFileName: sanitizedName,
  warnings: warnings.length ? warnings : undefined,
  ...resolvedSourceMetadata,
}),
```

Set queue message metadata:

```ts
metadata: {
  title: resolvedTitle,
  documentType: resolvedDocumentType,
  uploadedBy: actorId,
  sourceType: resolvedSourceType,
  ...resolvedSourceMetadata,
},
```

- [ ] **Step 4: Run test to verify it passes**

Run:

```bash
pnpm test -- tests/document-storage.server.test.ts -t "persists public upload link metadata"
```

Expected: PASS.

- [ ] **Step 5: Commit**

Run:

```bash
git add app/lib/services/document-storage.server.ts tests/document-storage.server.test.ts
git commit -m "feat: tag public upload link documents"
```

---

### Task 4: Caregiver Upload Link API

**Files:**
- Create: `app/routes/api/managed-patient-upload-links.ts`
- Modify: `app/routes.ts`
- Test: `tests/api.managed-patient-upload-links.test.ts`
- Test: `tests/routes-config.test.ts`

- [ ] **Step 1: Write failing API tests**

Create `tests/api.managed-patient-upload-links.test.ts`:

```ts
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("~/middlewares/auth-guard", () => ({ requireUser: vi.fn() }));
vi.mock("~/lib/i18n/server", () => ({
  resolveRequestLanguage: vi.fn(),
}));
vi.mock("~/lib/services/proxy-patient.server", () => ({
  resolveProxyContext: vi.fn(),
}));
vi.mock("~/lib/services/managed-patient-upload-link.server", () => ({
  createOrGetManagedPatientUploadLink: vi.fn(),
  revokeManagedPatientUploadLink: vi.fn(),
}));

import { resolveRequestLanguage } from "~/lib/i18n/server";
import {
  createOrGetManagedPatientUploadLink,
  revokeManagedPatientUploadLink,
} from "~/lib/services/managed-patient-upload-link.server";
import { resolveProxyContext } from "~/lib/services/proxy-patient.server";
import { requireUser } from "~/middlewares/auth-guard";
import { action } from "~/routes/api/managed-patient-upload-links";

describe("managed patient upload link caregiver API", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(resolveRequestLanguage).mockResolvedValue({
      language: "en",
      source: "default",
    });
    vi.mocked(requireUser).mockResolvedValue({
      user: { id: "caregiver-1", role: "caregiver_support" },
    } as never);
    vi.mocked(resolveProxyContext).mockResolvedValue({
      proxyPatient: { id: "proxy-1" },
      billingUserId: "caregiver-1",
    } as never);
    vi.mocked(createOrGetManagedPatientUploadLink).mockResolvedValue({
      id: "link-1",
      patientId: "proxy-1",
      status: "active",
      token: "token-1",
      url: "https://polaris.test/upload/managed-patient/token-1",
      tokenHint: "token-1",
      agreementAcceptedAt: null,
      lastUsedAt: null,
      revokedAt: null,
      createdAt: new Date("2026-04-30T00:00:00.000Z"),
    } as never);
  });

  it("creates a link after validating caregiver ownership", async () => {
    const formData = new FormData();
    formData.set("intent", "create");
    formData.set("proxyPatientId", "proxy-1");

    const result = await action({
      request: new Request("https://polaris.test/api/managed-patient-upload-links", {
        method: "POST",
        body: formData,
      }),
      context: { cloudflare: { env: { BETTER_AUTH_SECRET: "secret" } } },
      params: {},
    } as never);

    expect(resolveProxyContext).toHaveBeenCalledWith("caregiver-1", "proxy-1");
    expect(createOrGetManagedPatientUploadLink).toHaveBeenCalledWith({
      caregiverId: "caregiver-1",
      patientId: "proxy-1",
      env: { BETTER_AUTH_SECRET: "secret" },
      origin: "https://polaris.test",
    });
    expect((result as { data: { link: { url: string } } }).data.link.url)
      .toBe("https://polaris.test/upload/managed-patient/token-1");
  });

  it("revokes a link after validating caregiver ownership", async () => {
    const formData = new FormData();
    formData.set("intent", "revoke");
    formData.set("proxyPatientId", "proxy-1");
    formData.set("linkId", "link-1");

    await action({
      request: new Request("https://polaris.test/api/managed-patient-upload-links", {
        method: "POST",
        body: formData,
      }),
      context: { cloudflare: { env: {} } },
      params: {},
    } as never);

    expect(revokeManagedPatientUploadLink).toHaveBeenCalledWith({
      caregiverId: "caregiver-1",
      patientId: "proxy-1",
      linkId: "link-1",
    });
  });
});
```

Add this assertion to `tests/routes-config.test.ts`:

```ts
it("includes managed patient upload link routes", () => {
  const json = JSON.stringify(routes);
  expect(json).toContain("routes/api/managed-patient-upload-links.ts");
  expect(json).toContain(
    "routes/api/managed-patient-upload-links.$token.documents.ts",
  );
  expect(json).toContain("routes/upload.managed-patient.$token.tsx");
});
```

- [ ] **Step 2: Run tests to verify they fail**

Run:

```bash
pnpm test -- tests/api.managed-patient-upload-links.test.ts tests/routes-config.test.ts
```

Expected: FAIL because route modules are missing.

- [ ] **Step 3: Implement caregiver API route**

Create `app/routes/api/managed-patient-upload-links.ts`:

```ts
import { data } from "react-router";
import { isCaregiverRole } from "~/lib/constants/roles";
import { getMergedDictionary } from "~/lib/i18n/dictionaries.sync.server";
import { resolveRequestLanguage } from "~/lib/i18n/server";
import {
  createOrGetManagedPatientUploadLink,
  revokeManagedPatientUploadLink,
} from "~/lib/services/managed-patient-upload-link.server";
import { resolveProxyContext } from "~/lib/services/proxy-patient.server";
import { requireUser } from "~/middlewares/auth-guard";
import type { Route } from "./+types/managed-patient-upload-links";

export async function action({ request, context }: Route.ActionArgs) {
  const { user } = await requireUser(request);
  const { language } = await resolveRequestLanguage(request);
  const uiCopy = getMergedDictionary(language);
  const copy = uiCopy.dashboard.caregiver.uploadLinks;

  if (!isCaregiverRole(user.role)) {
    return data(
      { status: "error", message: uiCopy.common.messages.forbidden },
      { status: 403 },
    );
  }
  if (request.method.toUpperCase() !== "POST") {
    return data(
      { status: "error", message: uiCopy.common.messages.methodNotAllowed },
      { status: 405 },
    );
  }

  const formData = await request.formData();
  const intent = formData.get("intent");
  const proxyPatientId = formData.get("proxyPatientId");
  if (typeof proxyPatientId !== "string" || !proxyPatientId.trim()) {
    return data(
      { status: "error", message: uiCopy.common.messages.patientIdRequired },
      { status: 400 },
    );
  }

  const { proxyPatient } = await resolveProxyContext(
    user.id,
    proxyPatientId.trim(),
  );
  const origin = new URL(request.url).origin;

  if (intent === "create") {
    const link = await createOrGetManagedPatientUploadLink({
      caregiverId: user.id,
      patientId: proxyPatient.id,
      env: context.cloudflare.env,
      origin,
    });
    return data({ status: "success", message: copy.toasts.created, link });
  }

  if (intent === "revoke") {
    const linkId = formData.get("linkId");
    if (typeof linkId !== "string" || !linkId.trim()) {
      return data(
        { status: "error", message: uiCopy.common.messages.invalidRequest },
        { status: 400 },
      );
    }
    await revokeManagedPatientUploadLink({
      caregiverId: user.id,
      patientId: proxyPatient.id,
      linkId: linkId.trim(),
    });
    return data({ status: "success", message: copy.toasts.revoked });
  }

  return data(
    { status: "error", message: uiCopy.common.messages.invalidAction },
    { status: 400 },
  );
}
```

- [ ] **Step 4: Register routes**

In `app/routes.ts`, add:

```ts
route(
  "managed-patient-upload-links",
  "routes/api/managed-patient-upload-links.ts",
),
route(
  "managed-patient-upload-links/:token/documents",
  "routes/api/managed-patient-upload-links.$token.documents.ts",
),
```

inside `apiRoutes`, and add:

```ts
route(
  "upload/managed-patient/:token",
  "routes/upload.managed-patient.$token.tsx",
),
```

before authenticated routes.

- [ ] **Step 5: Run tests to verify API route passes and route-config still fails only for missing public modules**

Run:

```bash
pnpm test -- tests/api.managed-patient-upload-links.test.ts tests/routes-config.test.ts
```

Expected: API tests pass; route-config may still fail until the public page and public upload API route files are created in later tasks. If React Router import fails immediately, create temporary route modules that throw `new Response("not implemented", { status: 501 })` and replace them in later tasks.

- [ ] **Step 6: Commit**

Run:

```bash
git add app/routes.ts app/routes/api/managed-patient-upload-links.ts tests/api.managed-patient-upload-links.test.ts tests/routes-config.test.ts
git commit -m "feat: add caregiver upload link api"
```

---

### Task 5: DocumentUploadPanel Public-Link Support

**Files:**
- Modify: `app/components/documents/document-upload-panel.tsx`
- Test: `tests/document-upload-panel.test.tsx`

- [ ] **Step 1: Write failing panel tests**

In `tests/document-upload-panel.test.tsx`, update `MockXMLHttpRequest`:

```ts
method = "";
url = "";
body: FormData | null = null;

open(method: string, url: string) {
  this.method = method;
  this.url = url;
}

send(body?: Document | XMLHttpRequestBodyInit | null) {
  this.body = body instanceof FormData ? body : null;
  MockXMLHttpRequest.instances.push(this);
  MockXMLHttpRequest.inFlight += 1;
  MockXMLHttpRequest.maxInFlight = Math.max(
    MockXMLHttpRequest.maxInFlight,
    MockXMLHttpRequest.inFlight,
  );
}
```

Add tests:

```ts
it("posts to a custom endpoint with additional form fields", () => {
  const { container } = render(
    <DocumentUploadPanel
      uploadEndpoint="/api/managed-patient-upload-links/token-1/documents"
      getAdditionalFormFields={() => ({ agreementAccepted: "true" })}
      showFeatures={false}
      showDetailLinks={false}
    />,
  );
  const input = container.querySelector(
    'input[type="file"]',
  ) as HTMLInputElement;

  fireEvent.change(input, {
    target: {
      files: [
        new File(["%PDF-1.4\n"], "scan.pdf", { type: "application/pdf" }),
      ],
    },
  });

  const request = MockXMLHttpRequest.instances[0];
  expect(request?.url).toBe(
    "/api/managed-patient-upload-links/token-1/documents",
  );
  expect(request?.body?.get("agreementAccepted")).toBe("true");
});

it("blocks uploads when disabled", () => {
  const { container } = render(
    <DocumentUploadPanel
      disabled
      disabledMessage="Accept the agreement first."
      showFeatures={false}
    />,
  );
  const input = container.querySelector(
    'input[type="file"]',
  ) as HTMLInputElement;

  fireEvent.change(input, {
    target: {
      files: [
        new File(["%PDF-1.4\n"], "scan.pdf", { type: "application/pdf" }),
      ],
    },
  });

  expect(MockXMLHttpRequest.instances).toHaveLength(0);
  expect(toast.error).toHaveBeenCalledWith("Accept the agreement first.");
});
```

- [ ] **Step 2: Run tests to verify they fail**

Run:

```bash
pnpm test -- tests/document-upload-panel.test.tsx
```

Expected: FAIL because the props are not implemented.

- [ ] **Step 3: Extend component props**

In `DocumentUploadPanelProps`, add:

```ts
  uploadEndpoint?: string;
  getAdditionalFormFields?: () => Record<string, string> | null;
  disabled?: boolean;
  disabledMessage?: string;
  showFeatures?: boolean;
```

Default them:

```ts
  uploadEndpoint = "/api/documents",
  getAdditionalFormFields,
  disabled = false,
  disabledMessage,
  showFeatures = true,
```

In `enqueueUpload`, before file validation:

```ts
if (disabled) {
  if (disabledMessage) {
    toast.error(disabledMessage);
  }
  return null;
}
```

Add `disabled` and `disabledMessage` to the callback dependencies.

In `startUpload`, after appending existing fields:

```ts
const additionalFields = getAdditionalFormFields?.();
if (additionalFields) {
  for (const [key, value] of Object.entries(additionalFields)) {
    formData.append(key, value);
  }
}
xhr.open("POST", uploadEndpoint);
```

Add `getAdditionalFormFields` and `uploadEndpoint` to dependencies.

Wrap the feature grid:

```tsx
{showFeatures ? (
  <div className="grid gap-4 text-sm md:grid-cols-2">
    ...
  </div>
) : null}
```

- [ ] **Step 4: Run tests to verify they pass**

Run:

```bash
pnpm test -- tests/document-upload-panel.test.tsx
```

Expected: PASS.

- [ ] **Step 5: Commit**

Run:

```bash
git add app/components/documents/document-upload-panel.tsx tests/document-upload-panel.test.tsx
git commit -m "feat: support public document upload endpoint"
```

---

### Task 6: Public Upload API

**Files:**
- Create: `app/routes/api/managed-patient-upload-links.$token.documents.ts`
- Test: `tests/api.managed-patient-upload-link-documents.test.ts`

- [ ] **Step 1: Write failing public upload API tests**

Create `tests/api.managed-patient-upload-link-documents.test.ts`:

```ts
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("~/lib/i18n/server", () => ({
  resolveRequestLanguage: vi.fn(),
}));
vi.mock("~/lib/services/managed-patient-upload-link.server", () => ({
  acceptManagedPatientUploadLinkAgreement: vi.fn(),
  markManagedPatientUploadLinkUsed: vi.fn(),
  resolveManagedPatientUploadLinkToken: vi.fn(),
  UPLOAD_LINK_AGREEMENT_VERSION: "patient-upload-link-v1",
}));
vi.mock("~/lib/services/document-storage.server", () => ({
  DocumentStorageError: class DocumentStorageError extends Error {
    constructor(
      message: string,
      public readonly statusCode = 400,
      public readonly metadata?: Record<string, unknown>,
    ) {
      super(message);
    }
  },
  uploadPatientDocument: vi.fn(),
}));

import { resolveRequestLanguage } from "~/lib/i18n/server";
import {
  acceptManagedPatientUploadLinkAgreement,
  markManagedPatientUploadLinkUsed,
  resolveManagedPatientUploadLinkToken,
} from "~/lib/services/managed-patient-upload-link.server";
import { uploadPatientDocument } from "~/lib/services/document-storage.server";
import { action } from "~/routes/api/managed-patient-upload-links.$token.documents";

describe("public managed patient upload documents API", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(resolveRequestLanguage).mockResolvedValue({
      language: "en",
      source: "default",
    });
    vi.mocked(resolveManagedPatientUploadLinkToken).mockResolvedValue({
      id: "link-1",
      patient: { id: "proxy-1", role: "patient" },
      caregiverId: "caregiver-1",
      billingUserId: "caregiver-1",
      agreementAccepted: false,
      agreementVersion: null,
      agreementAcceptedAt: null,
      language: "es",
    } as never);
    vi.mocked(uploadPatientDocument).mockResolvedValue({
      documentId: "doc-1",
      warnings: [],
    } as never);
  });

  it("requires agreement before first upload", async () => {
    const formData = new FormData();
    formData.set("file", new File(["%PDF-1.4\n"], "scan.pdf", {
      type: "application/pdf",
    }));

    const result = await action({
      request: new Request(
        "https://polaris.test/api/managed-patient-upload-links/token-1/documents",
        { method: "POST", body: formData },
      ),
      params: { token: "token-1" },
      context: { cloudflare: { env: {} } },
    } as never);

    expect((result as { init?: { status?: number } }).init?.status).toBe(400);
    expect(uploadPatientDocument).not.toHaveBeenCalled();
  });

  it("accepts agreement and uploads through caregiver billing", async () => {
    const formData = new FormData();
    formData.set("agreementAccepted", "true");
    formData.set("file", new File(["%PDF-1.4\n"], "scan.pdf", {
      type: "application/pdf",
    }));

    await action({
      request: new Request(
        "https://polaris.test/api/managed-patient-upload-links/token-1/documents",
        {
          method: "POST",
          body: formData,
          headers: {
            "user-agent": "vitest",
            "cf-connecting-ip": "203.0.113.10",
          },
        },
      ),
      params: { token: "token-1" },
      context: { cloudflare: { env: {} } },
    } as never);

    expect(acceptManagedPatientUploadLinkAgreement).toHaveBeenCalledWith({
      linkId: "link-1",
      ipAddress: "203.0.113.10",
      userAgent: "vitest",
    });
    expect(uploadPatientDocument).toHaveBeenCalledWith(
      expect.objectContaining({
        patientId: "proxy-1",
        billingUserId: "caregiver-1",
        actorId: "caregiver-1",
        userRole: "caregiver_support",
        sourceType: "patient_upload_link",
        language: "es",
        uiLanguage: "en",
      }),
    );
    expect(markManagedPatientUploadLinkUsed).toHaveBeenCalledWith("link-1");
  });
});
```

- [ ] **Step 2: Run tests to verify they fail**

Run:

```bash
pnpm test -- tests/api.managed-patient-upload-link-documents.test.ts
```

Expected: FAIL because the route module does not exist.

- [ ] **Step 3: Implement public upload API**

Create `app/routes/api/managed-patient-upload-links.$token.documents.ts`:

```ts
import { data } from "react-router";
import { getMergedDictionary } from "~/lib/i18n/dictionaries.sync.server";
import { resolveRequestLanguage } from "~/lib/i18n/server";
import {
  acceptManagedPatientUploadLinkAgreement,
  markManagedPatientUploadLinkUsed,
  resolveManagedPatientUploadLinkToken,
  UPLOAD_LINK_AGREEMENT_VERSION,
} from "~/lib/services/managed-patient-upload-link.server";
import {
  DocumentStorageError,
  uploadPatientDocument,
} from "~/lib/services/document-storage.server";
import { PaymentRequiredError } from "~/lib/services/payment-gate.server";
import type { DocumentMutationResponse } from "~/types/documents";
import type { Route } from "./+types/managed-patient-upload-links.$token.documents";

export async function action({ request, params, context }: Route.ActionArgs) {
  const { language: requestLanguage } = await resolveRequestLanguage(request);
  const uiCopy = getMergedDictionary(requestLanguage);
  const copy = uiCopy.publicUpload;
  const token = params.token;
  if (!token) {
    return data<DocumentMutationResponse>(
      { status: "error", message: copy.unavailable.message },
      { status: 404 },
    );
  }

  const link = await resolveManagedPatientUploadLinkToken(token);
  if (!link) {
    return data<DocumentMutationResponse>(
      { status: "error", message: copy.unavailable.message },
      { status: 410 },
    );
  }

  const formData = await request.formData();
  const fileEntry = formData.get("file");
  if (!(fileEntry instanceof File)) {
    return data<DocumentMutationResponse>(
      {
        status: "error",
        message: uiCopy.dashboard.documents.upload.messages.documentFileRequired,
      },
      { status: 400 },
    );
  }

  const agreementAlreadyAccepted = link.agreementAccepted;
  const agreementAcceptedNow = formData.get("agreementAccepted") === "true";
  if (!agreementAlreadyAccepted && !agreementAcceptedNow) {
    return data<DocumentMutationResponse>(
      { status: "error", message: copy.agreement.requiredMessage },
      { status: 400 },
    );
  }

  if (!agreementAlreadyAccepted) {
    await acceptManagedPatientUploadLinkAgreement({
      linkId: link.id,
      ipAddress: resolveIpAddress(request),
      userAgent: request.headers.get("user-agent"),
    });
  }

  try {
    const acceptedAt =
      link.agreementAcceptedAt?.toISOString() ?? new Date().toISOString();
    const result = await uploadPatientDocument({
      patientId: link.patient.id,
      billingUserId: link.billingUserId,
      actorId: link.caregiverId,
      userRole: "caregiver_support",
      env: context.cloudflare.env,
      file: fileEntry,
      title:
        typeof formData.get("title") === "string"
          ? (formData.get("title") as string)
          : fileEntry.name,
      documentType:
        typeof formData.get("documentType") === "string"
          ? (formData.get("documentType") as string)
          : fileEntry.type,
      language: link.language,
      uiLanguage: requestLanguage,
      sourceType: "patient_upload_link",
      sourceMetadata: {
        uploadLinkId: link.id,
        agreementVersion:
          link.agreementVersion ?? UPLOAD_LINK_AGREEMENT_VERSION,
        agreementAcceptedAt: acceptedAt,
      },
    });
    await markManagedPatientUploadLinkUsed(link.id);
    return data<DocumentMutationResponse>(
      {
        status: "success",
        message: uiCopy.dashboard.documents.upload.messages.processingStarted,
        documentId: result.documentId,
        warnings: result.warnings,
      },
      { status: 201 },
    );
  } catch (error) {
    if (error instanceof PaymentRequiredError) {
      return data<DocumentMutationResponse>(
        {
          status: "error",
          errorCode: "payment_required",
          message: copy.paymentRequired,
        },
        { status: 402 },
      );
    }
    if (error instanceof DocumentStorageError) {
      const message =
        error.statusCode === 409
          ? uiCopy.dashboard.documents.upload.messages.duplicate
              .alreadyUploadedToast
          : error.message;
      return data<DocumentMutationResponse>(
        { status: "error", message },
        { status: error.statusCode },
      );
    }
    return data<DocumentMutationResponse>(
      {
        status: "error",
        message: uiCopy.dashboard.documents.upload.messages.uploadFailed,
      },
      { status: 500 },
    );
  }
}

function resolveIpAddress(request: Request) {
  return (
    request.headers.get("cf-connecting-ip") ??
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ??
    null
  );
}
```

- [ ] **Step 4: Run tests to verify they pass**

Run:

```bash
pnpm test -- tests/api.managed-patient-upload-link-documents.test.ts
```

Expected: PASS.

- [ ] **Step 5: Commit**

Run:

```bash
git add app/routes/api/managed-patient-upload-links.$token.documents.ts tests/api.managed-patient-upload-link-documents.test.ts
git commit -m "feat: upload documents through public managed links"
```

---

### Task 7: I18n Copy

**Files:**
- Modify: `app/lib/i18n/locales/en.ts`
- Test: `tests/i18n-locales-audit.test.ts`

- [ ] **Step 1: Write failing i18n presence test**

Add this test to `tests/i18n-locales-audit.test.ts`:

```ts
it("has managed patient upload link copy in the English fallback", () => {
  expect(en.dashboard.caregiver.uploadLinks.createButton).toBe(
    "Create upload link",
  );
  expect(en.publicUpload.agreement.checkboxLabel).toContain(
    "de-identified research",
  );
});
```

Import `en` if the file does not already import it:

```ts
import { en } from "~/lib/i18n/locales/en";
```

- [ ] **Step 2: Run test to verify it fails**

Run:

```bash
pnpm test -- tests/i18n-locales-audit.test.ts -t "managed patient upload link copy"
```

Expected: FAIL because the keys do not exist.

- [ ] **Step 3: Add English fallback copy**

In `app/lib/i18n/locales/en.ts`, add `uploadLinks` inside `dashboard.caregiver`:

```ts
uploadLinks: {
  title: "Patient upload link",
  description:
    "Share a secure reusable link so this patient can upload records without signing in.",
  createButton: "Create upload link",
  creating: "Creating…",
  activeBadge: "Active",
  revokedBadge: "Revoked",
  copyButton: "Copy link",
  revokeButton: "Revoke link",
  revoking: "Revoking…",
  empty: "No upload link has been created for this patient.",
  activeDescription:
    "Anyone with this URL can upload records for this managed patient until you revoke it.",
  revokedDescription:
    "This link has been revoked. Create a new link when uploads are needed again.",
  agreementAcceptedTemplate: "Agreement accepted {date}",
  lastUsedTemplate: "Last used {date}",
  neverUsed: "Not used yet",
  toasts: {
    created: "Upload link is ready.",
    revoked: "Upload link revoked.",
    copied: "Upload link copied.",
    copyFailed: "We couldn't copy the link. Select and copy it manually.",
    failed: "Upload link action failed.",
  },
},
```

Add top-level `publicUpload` near other top-level sections:

```ts
publicUpload: {
  metaTitle: "Upload health records",
  title: "Upload health records",
  subtitle:
    "Send records to your Polaris care workspace. You can return to this link whenever you need to upload more files.",
  acceptedNotice:
    "The upload agreement has already been accepted for this link.",
  paymentRequired:
    "The caregiver needs to add credits before these records can be processed. Please contact them and try again later.",
  unavailable: {
    title: "This upload link is unavailable",
    message:
      "The link may have been revoked or entered incorrectly. Please ask the caregiver for a new upload link.",
  },
  agreement: {
    title: "Upload agreement",
    description:
      "Please review and accept before uploading documents through this link.",
    checkboxLabel:
      "I confirm I am authorized to submit these documents. I agree that Polaris may store and analyze them for this patient's care workspace and may use de-identified information from them for research, analytics, safety, quality, and model-improvement purposes. This agreement applies to later uploads through this same link unless the caregiver revokes it.",
    requiredMessage: "Accept the upload agreement before adding files.",
  },
},
```

- [ ] **Step 4: Run test to verify it passes**

Run:

```bash
pnpm test -- tests/i18n-locales-audit.test.ts -t "managed patient upload link copy"
```

Expected: PASS.

- [ ] **Step 5: Commit**

Run:

```bash
git add app/lib/i18n/locales/en.ts tests/i18n-locales-audit.test.ts
git commit -m "feat: add upload link copy"
```

---

### Task 8: Public Upload Page

**Files:**
- Create: `app/routes/upload.managed-patient.$token.tsx`
- Test: `tests/managed-patient-upload-public-route.test.tsx`

- [ ] **Step 1: Write failing public route tests**

Create `tests/managed-patient-upload-public-route.test.tsx`:

```tsx
import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("~/lib/services/managed-patient-upload-link.server", () => ({
  resolveManagedPatientUploadLinkToken: vi.fn(),
}));

import { resolveManagedPatientUploadLinkToken } from "~/lib/services/managed-patient-upload-link.server";
import PublicUploadRoute, {
  loader,
} from "~/routes/upload.managed-patient.$token";

describe("public managed patient upload route", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("loads copy in the managed patient's preferred language", async () => {
    vi.mocked(resolveManagedPatientUploadLinkToken).mockResolvedValue({
      id: "link-1",
      patient: { id: "proxy-1" },
      caregiverId: "caregiver-1",
      billingUserId: "caregiver-1",
      agreementAccepted: true,
      agreementVersion: "patient-upload-link-v1",
      agreementAcceptedAt: new Date("2026-04-30T00:00:00.000Z"),
      language: "es",
    } as never);

    const result = await loader({
      request: new Request(
        "https://polaris.test/upload/managed-patient/token-1",
      ),
      params: { token: "token-1" },
      context: { cloudflare: { env: {} } },
    } as never);

    expect((result as { data: { language: string } }).data.language).toBe("es");
  });

  it("renders agreement text before acceptance", () => {
    render(
      <PublicUploadRoute
        loaderData={{
          token: "token-1",
          language: "en",
          direction: "ltr",
          dictionary: {
            publicUpload: {
              title: "Upload health records",
              subtitle: "Upload subtitle",
              acceptedNotice: "Agreement accepted",
              paymentRequired: "Contact caregiver",
              unavailable: {
                title: "Unavailable",
                message: "Ask for a new link.",
              },
              agreement: {
                title: "Upload agreement",
                description: "Review first.",
                checkboxLabel: "I agree to de-identified research use.",
                requiredMessage: "Accept first.",
              },
            },
            dashboard: {
              documents: {
                upload: {
                  dragDrop: "Drop files here or",
                  browse: "browse",
                  acceptsTemplate: "PDF up to {size}MB",
                  features: {
                    triage: { title: "", description: "" },
                    storage: { title: "", description: "" },
                  },
                  messages: {
                    invalidTypeTemplate: "{file} invalid",
                    tooLargeTemplate: "{file} too large {size}",
                    successTemplate: "{file} uploaded",
                    unexpectedResponse: "Unexpected",
                    uploadFailed: "Failed",
                    paymentRequiredToast: "Pay",
                    documentFileRequired: "File required",
                    unreachable: "Unreachable",
                    duplicate: {
                      alreadyUploadedToast: "Duplicate",
                      alreadyUploadedInline: "Duplicate",
                      viewDocument: "View",
                    },
                  },
                },
              },
            },
          },
          agreementAccepted: false,
          unavailable: false,
        }}
      />,
    );

    expect(screen.getByText("Upload health records")).toBeInTheDocument();
    expect(screen.getByText("Upload agreement")).toBeInTheDocument();
    expect(
      screen.getByLabelText(/de-identified research use/i),
    ).toBeInTheDocument();
  });
});
```

Use `as never` if the partial dictionary type is too narrow for this component-only test.

- [ ] **Step 2: Run test to verify it fails**

Run:

```bash
pnpm test -- tests/managed-patient-upload-public-route.test.tsx
```

Expected: FAIL because the route module does not exist.

- [ ] **Step 3: Implement public route**

Create `app/routes/upload.managed-patient.$token.tsx`:

```tsx
import { CheckCircleIcon, ShieldCheckIcon } from "lucide-react";
import { useCallback, useMemo, useState } from "react";
import { data } from "react-router";
import { AppLogo } from "~/components/app-logo";
import { DocumentUploadPanel } from "~/components/documents/document-upload-panel";
import { Alert, AlertDescription, AlertTitle } from "~/components/ui/alert";
import { Card, CardContent, CardHeader, CardTitle } from "~/components/ui/card";
import { Checkbox } from "~/components/ui/checkbox";
import { I18nProvider } from "~/lib/i18n/context";
import { getLanguageMetadata } from "~/lib/i18n/config";
import { getMergedDictionary } from "~/lib/i18n/dictionaries.sync.server";
import { resolveManagedPatientUploadLinkToken } from "~/lib/services/managed-patient-upload-link.server";
import type { Route } from "./+types/upload.managed-patient.$token";

export async function loader({ request, params }: Route.LoaderArgs) {
  const token = params.token;
  const resolved = token
    ? await resolveManagedPatientUploadLinkToken(token)
    : null;
  if (!token || !resolved) {
    const dictionary = getMergedDictionary("en");
    return data({
      token: null,
      unavailable: true,
      agreementAccepted: false,
      language: "en" as const,
      direction: "ltr" as const,
      dictionary,
    });
  }

  const dictionary = getMergedDictionary(resolved.language);
  const direction = getLanguageMetadata(resolved.language).direction;
  return data({
    token,
    unavailable: false,
    agreementAccepted: resolved.agreementAccepted,
    language: resolved.language,
    direction,
    dictionary,
  });
}
```

Render:

```tsx
export default function ManagedPatientUploadRoute({
  loaderData,
}: Route.ComponentProps) {
  const [agreementAccepted, setAgreementAccepted] = useState(
    loaderData.agreementAccepted,
  );
  const copy = loaderData.dictionary.publicUpload;
  const additionalFields = useCallback(
    () => (agreementAccepted ? { agreementAccepted: "true" } : null),
    [agreementAccepted],
  );
  const endpoint = useMemo(
    () =>
      loaderData.token
        ? `/api/managed-patient-upload-links/${encodeURIComponent(
            loaderData.token,
          )}/documents`
        : "",
    [loaderData.token],
  );

  return (
    <I18nProvider
      language={loaderData.language}
      dictionary={loaderData.dictionary}
    >
      <main
        dir={loaderData.direction}
        className="min-h-screen bg-muted/20 px-4 py-6 sm:px-6 lg:px-8"
      >
        <div className="mx-auto flex w-full max-w-3xl flex-col gap-6">
          <AppLogo />
          {loaderData.unavailable ? (
            <Card>
              <CardHeader>
                <CardTitle>{copy.unavailable.title}</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-muted-foreground">
                  {copy.unavailable.message}
                </p>
              </CardContent>
            </Card>
          ) : (
            <>
              <header className="flex flex-col gap-2">
                <p className="font-semibold text-primary text-sm">Polaris</p>
                <h1 className="font-semibold text-3xl tracking-tight">
                  {copy.title}
                </h1>
                <p className="max-w-2xl text-muted-foreground">
                  {copy.subtitle}
                </p>
              </header>
              {loaderData.agreementAccepted ? (
                <Alert>
                  <CheckCircleIcon aria-hidden />
                  <AlertTitle>{copy.agreement.title}</AlertTitle>
                  <AlertDescription>{copy.acceptedNotice}</AlertDescription>
                </Alert>
              ) : (
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <ShieldCheckIcon className="size-5" aria-hidden />
                      {copy.agreement.title}
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="flex items-start gap-3">
                    <Checkbox
                      id="upload-agreement"
                      checked={agreementAccepted}
                      onCheckedChange={(value) =>
                        setAgreementAccepted(value === true)
                      }
                    />
                    <label
                      htmlFor="upload-agreement"
                      className="text-sm leading-6"
                    >
                      {copy.agreement.checkboxLabel}
                    </label>
                  </CardContent>
                </Card>
              )}
              <DocumentUploadPanel
                uploadEndpoint={endpoint}
                getAdditionalFormFields={additionalFields}
                disabled={!agreementAccepted}
                disabledMessage={copy.agreement.requiredMessage}
                showFeatures={false}
                showDetailLinks={false}
                documentsBasePath=""
              />
            </>
          )}
        </div>
      </main>
    </I18nProvider>
  );
}
```

- [ ] **Step 4: Run test to verify it passes**

Run:

```bash
pnpm test -- tests/managed-patient-upload-public-route.test.tsx
```

Expected: PASS.

- [ ] **Step 5: Commit**

Run:

```bash
git add app/routes/upload.managed-patient.$token.tsx tests/managed-patient-upload-public-route.test.tsx
git commit -m "feat: add public managed patient upload page"
```

---

### Task 9: Caregiver Link Card In Managed Patient Documents

**Files:**
- Create: `app/components/caregiver/proxy/patient-upload-link-card.tsx`
- Modify: `app/routes/dashboard/managed-patients.$proxyPatientId/documents.tsx`
- Test: `tests/managed-patient-documents-upload-link.test.tsx`

- [ ] **Step 1: Write failing UI test**

Create `tests/managed-patient-documents-upload-link.test.tsx`:

```tsx
import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { PatientUploadLinkCard } from "~/components/caregiver/proxy/patient-upload-link-card";

vi.mock("react-router", async (importOriginal) => {
  const actual = await importOriginal<typeof import("react-router")>();
  return {
    ...actual,
    useFetcher: () => ({
      Form: (props: React.ComponentProps<"form">) => <form {...props} />,
      state: "idle",
      data: null,
    }),
  };
});

vi.mock("~/lib/i18n/context", () => ({
  useTranslations: () => ({
    dashboard: {
      caregiver: {
        uploadLinks: {
          title: "Patient upload link",
          description: "Share a reusable link.",
          createButton: "Create upload link",
          creating: "Creating…",
          activeBadge: "Active",
          revokedBadge: "Revoked",
          copyButton: "Copy link",
          revokeButton: "Revoke link",
          revoking: "Revoking…",
          empty: "No upload link has been created.",
          activeDescription: "Anyone with this URL can upload.",
          revokedDescription: "This link was revoked.",
          agreementAcceptedTemplate: "Agreement accepted {date}",
          lastUsedTemplate: "Last used {date}",
          neverUsed: "Not used yet",
          toasts: {
            created: "Ready",
            revoked: "Revoked",
            copied: "Copied",
            copyFailed: "Copy failed",
            failed: "Failed",
          },
        },
      },
    },
  }),
}));

describe("PatientUploadLinkCard", () => {
  it("renders create state when no link exists", () => {
    render(
      <PatientUploadLinkCard
        proxyPatientId="proxy-1"
        link={null}
        onChanged={() => undefined}
      />,
    );

    expect(screen.getByText("Patient upload link")).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Create upload link" }),
    ).toBeInTheDocument();
  });

  it("renders active copy and revoke controls", () => {
    render(
      <PatientUploadLinkCard
        proxyPatientId="proxy-1"
        link={{
          id: "link-1",
          patientId: "proxy-1",
          status: "active",
          url: "https://polaris.test/upload/managed-patient/token-1",
          tokenHint: "token-1",
          agreementAcceptedAt: null,
          lastUsedAt: null,
          revokedAt: null,
          createdAt: new Date("2026-04-30T00:00:00.000Z"),
        }}
        onChanged={() => undefined}
      />,
    );

    expect(screen.getByText("Active")).toBeInTheDocument();
    expect(screen.getByDisplayValue(/upload\/managed-patient/)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Copy link" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Revoke link" })).toBeInTheDocument();
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run:

```bash
pnpm test -- tests/managed-patient-documents-upload-link.test.tsx
```

Expected: FAIL because the component does not exist.

- [ ] **Step 3: Implement caregiver card**

Create `app/components/caregiver/proxy/patient-upload-link-card.tsx` with:

- `PatientUploadLinkCard({ proxyPatientId, link, onChanged })`
- shadcn `Card`, `Badge`, `Button`, `Input`
- lucide `LinkIcon`, `CopyIcon`, `RotateCcwIcon`, `BanIcon`
- `useFetcher()` forms posting to `/api/managed-patient-upload-links`
- hidden fields:
  - `intent=create`, `proxyPatientId`
  - `intent=revoke`, `proxyPatientId`, `linkId`
- copy handler:

```ts
async function copyLink(value: string) {
  try {
    await navigator.clipboard.writeText(value);
    toast.success(t.toasts.copied);
  } catch {
    toast.error(t.toasts.copyFailed);
  }
}
```

- after fetcher returns `{ status: "success" }`, call `onChanged()`.
- no nested cards.

- [ ] **Step 4: Update managed documents route loader and render**

In `app/routes/dashboard/managed-patients.$proxyPatientId/documents.tsx`:

- Import `getManagedPatientUploadLinkForCaregiver`.
- Change loader signature to include `context`.
- After ownership validation, call:

```ts
const uploadLink = await getManagedPatientUploadLinkForCaregiver({
  caregiverId: user.id,
  patientId: proxyPatientId,
  env: context.cloudflare.env,
  origin: new URL(request.url).origin,
});
```

- Return `uploadLink`.
- Render:

```tsx
<PatientUploadLinkCard
  proxyPatientId={proxyPatientId}
  link={uploadLink}
  onChanged={() => revalidator.revalidate()}
/>
```

above `QueryClientProviderWrapper`.

- [ ] **Step 5: Run UI test to verify it passes**

Run:

```bash
pnpm test -- tests/managed-patient-documents-upload-link.test.tsx
```

Expected: PASS.

- [ ] **Step 6: Commit**

Run:

```bash
git add app/components/caregiver/proxy/patient-upload-link-card.tsx app/routes/dashboard/managed-patients.$proxyPatientId/documents.tsx tests/managed-patient-documents-upload-link.test.tsx
git commit -m "feat: show caregiver upload link controls"
```

---

### Task 10: Route Registration And Integration Verification

**Files:**
- Modify as needed from prior tasks only.
- Test: targeted feature tests and project lint/typecheck.

- [ ] **Step 1: Run route-config test**

Run:

```bash
pnpm test -- tests/routes-config.test.ts
```

Expected: PASS.

- [ ] **Step 2: Run feature test group**

Run:

```bash
pnpm test -- tests/managed-patient-upload-link.server.test.ts tests/api.managed-patient-upload-links.test.ts tests/api.managed-patient-upload-link-documents.test.ts tests/managed-patient-upload-public-route.test.tsx tests/managed-patient-documents-upload-link.test.tsx tests/document-upload-panel.test.tsx tests/drizzle-meta.test.ts
```

Expected: PASS.

- [ ] **Step 3: Run lint/typecheck**

Run:

```bash
pnpm lint
```

Expected: PASS with Biome and `tsc` clean.

- [ ] **Step 4: Run full test suite if time allows**

Run:

```bash
pnpm test
```

Expected: PASS. If unrelated existing tests fail, capture exact failures and do not mark complete until feature tests plus lint are clean.

- [ ] **Step 5: Commit any integration fixes**

Run:

```bash
git status --short
git add <changed-feature-files>
git commit -m "fix: complete managed patient upload link integration"
```

Only commit if this task produced additional changes.

---

## Self-Review

Spec coverage:

- Durable caregiver-created link: Tasks 1, 2, 4, 9.
- Anyone with URL can upload without sign-in: Tasks 6 and 8.
- Caregiver revocation: Tasks 2, 4, 9.
- Clean drag-and-drop page with browse: Tasks 5 and 8.
- Agreement required once per link: Tasks 2, 6, 8.
- Agreement covers care analysis plus de-identified research/model improvement: Task 7.
- Language follows managed patient preference: Tasks 2 and 8.
- Existing upload pipeline reused: Tasks 3 and 6.
- No public document listing/detail links: Tasks 5, 6, 8.
- Tests and verification: Tasks 1 through 10.

Placeholder scan:

- No incomplete-marker instructions are present.
- Each task has exact file paths, commands, expected failure/pass behavior, and code snippets for the core changes.

Type consistency:

- Service exports used by routes/tests are consistently named:
  `createOrGetManagedPatientUploadLink`,
  `getManagedPatientUploadLinkForCaregiver`,
  `resolveManagedPatientUploadLinkToken`,
  `acceptManagedPatientUploadLinkAgreement`,
  `markManagedPatientUploadLinkUsed`, and
  `revokeManagedPatientUploadLink`.
- Route paths align with `app/routes.ts` entries and route module filenames.
- `sourceType: "patient_upload_link"` and `sourceMetadata` are used consistently across public API and document storage.
