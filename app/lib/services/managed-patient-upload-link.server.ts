import type { Env } from "@workers/shared/bindings";
import { and, desc, eq, gt, gte, lt, lte, or, sql } from "drizzle-orm";
import { sha256Hex } from "~/lib/crypto/hash";
import { db } from "~/lib/database/db.server";
import {
  patientDocumentUploadLinks,
  patientDocumentUploadSubmissions,
  patientProfiles,
  user,
} from "~/lib/database/schema";
import { DEFAULT_LANGUAGE, isLanguageCode } from "~/lib/i18n/config";
import type { LanguageCode } from "~/lib/i18n/types";

export const UPLOAD_LINK_AGREEMENT_VERSION = "patient-upload-link-v1";
export const MANAGED_PATIENT_UPLOAD_LINK_TTL_MS = 24 * 60 * 60 * 1000;
export const MANAGED_PATIENT_UPLOAD_LINK_MAX_USES = 1;
export const MANAGED_PATIENT_UPLOAD_LINK_MAX_BYTES = 20 * 1024 * 1024;
export const MANAGED_PATIENT_UPLOAD_REQUEST_MAX_BYTES =
  MANAGED_PATIENT_UPLOAD_LINK_MAX_BYTES + 2 * 1024 * 1024;

const MAX_CONFIGURED_UPLOAD_LINK_USES = 10;
const MIN_UPLOAD_LINK_TTL_MS = 5 * 60 * 1000;

export type ManagedPatientUploadLinkStatus =
  | "active"
  | "revoked"
  | "expired"
  | "consumed";

type UploadLinkRow = typeof patientDocumentUploadLinks.$inferSelect;

export type CaregiverUploadLinkView = {
  id: string;
  patientId: string;
  status: ManagedPatientUploadLinkStatus;
  url: string | null;
  tokenHint: string;
  expiresAt: Date;
  maxUses: number;
  useCount: number;
  maxBytes: number;
  usedBytes: number;
  lastUsedAt: Date | null;
  consumedAt: Date | null;
  revokedAt: Date | null;
  createdAt: Date;
};

export type ResolvedUploadLink = {
  id: string;
  patient: typeof user.$inferSelect;
  caregiverId: string;
  caregiverName: string;
  billingUserId: string;
  expiresAt: Date;
  remainingUses: number;
  remainingBytes: number;
  language: LanguageCode;
};

export type ClaimedManagedPatientUploadSubmission = {
  id: string;
  linkId: string;
  byteCount: number;
};

export class ManagedPatientPublicUploadRequestError extends Error {
  constructor(
    message: string,
    public readonly statusCode: 400 | 413,
  ) {
    super(message);
    this.name = "ManagedPatientPublicUploadRequestError";
  }
}

export async function createOrGetManagedPatientUploadLink(input: {
  caregiverId: string;
  patientId: string;
  env: Env;
  origin?: string;
  expiresInMs?: number;
  maxUses?: number;
  maxBytes?: number;
}): Promise<CaregiverUploadLinkView & { token: string }> {
  await retireStaleManagedPatientUploadLinks({
    caregiverId: input.caregiverId,
    patientId: input.patientId,
  });
  const active = await findLatestLink(input.caregiverId, input.patientId, true);
  if (active) {
    const token = await decryptToken(active.tokenCiphertext, input.env);
    return {
      ...toCaregiverView(active, buildUploadUrl(token, input.origin)),
      token,
    };
  }

  const token = generateBearerToken();
  const tokenHash = await hashToken(token);
  const tokenCiphertext = await encryptToken(token, input.env);
  const now = new Date();
  const limits = resolveUploadLinkLimits(input);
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
      expiresAt: new Date(now.getTime() + limits.expiresInMs),
      maxUses: limits.maxUses,
      useCount: 0,
      maxBytes: limits.maxBytes,
      usedBytes: 0,
      consumedAt: null,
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

  if (!created) {
    throw new Error("upload_link_create_failed");
  }

  return {
    ...toCaregiverView(created, buildUploadUrl(token, input.origin)),
    token,
  };
}

export async function getManagedPatientUploadLinkForCaregiver(input: {
  caregiverId: string;
  patientId: string;
  env: Env;
  origin?: string;
}): Promise<CaregiverUploadLinkView | null> {
  await retireStaleManagedPatientUploadLinks({
    caregiverId: input.caregiverId,
    patientId: input.patientId,
  });
  const latest = await findLatestLink(input.caregiverId, input.patientId);
  if (!latest) {
    return null;
  }

  if (latest.status !== "active") {
    return toCaregiverView(latest, null);
  }

  const token = await decryptToken(latest.tokenCiphertext, input.env);
  return toCaregiverView(latest, buildUploadUrl(token, input.origin));
}

export async function resolveManagedPatientUploadLinkToken(
  token: string,
): Promise<ResolvedUploadLink | null> {
  const tokenHash = await hashToken(token);
  await retireStaleManagedPatientUploadLinks({ tokenHash });
  const now = new Date();
  const [row] = await db
    .select({
      link: patientDocumentUploadLinks,
      patient: user,
      profile: patientProfiles,
    })
    .from(patientDocumentUploadLinks)
    .innerJoin(user, eq(patientDocumentUploadLinks.patientId, user.id))
    .leftJoin(
      patientProfiles,
      eq(patientProfiles.patientId, patientDocumentUploadLinks.patientId),
    )
    .where(
      and(
        eq(patientDocumentUploadLinks.tokenHash, tokenHash),
        eq(user.banned, false),
        eq(user.isProxy, true),
        eq(user.proxyOwnerId, patientDocumentUploadLinks.caregiverId),
        eq(patientDocumentUploadLinks.status, "active"),
        gt(patientDocumentUploadLinks.expiresAt, now),
        lt(
          patientDocumentUploadLinks.useCount,
          patientDocumentUploadLinks.maxUses,
        ),
        lt(
          patientDocumentUploadLinks.usedBytes,
          patientDocumentUploadLinks.maxBytes,
        ),
      ),
    )
    .limit(1);

  if (!row) {
    return null;
  }

  const [caregiver] = await db
    .select({ name: user.name })
    .from(user)
    .where(and(eq(user.id, row.link.caregiverId), eq(user.banned, false)))
    .limit(1);

  if (!caregiver) {
    return null;
  }

  const language = resolveLanguage(
    row.patient.preferredLanguage,
    row.profile?.preferredLanguage,
  );

  return {
    id: row.link.id,
    patient: row.patient,
    caregiverId: row.link.caregiverId,
    caregiverName: caregiver.name,
    billingUserId: row.link.caregiverId,
    expiresAt: row.link.expiresAt,
    remainingUses: Math.max(0, row.link.maxUses - row.link.useCount),
    remainingBytes: Math.max(0, row.link.maxBytes - row.link.usedBytes),
    language,
  };
}

export async function claimManagedPatientUploadLinkSubmission(input: {
  linkId: string;
  patientId: string;
  billingUserId: string;
  byteCount: number;
  ipAddress?: string | null;
  userAgent?: string | null;
  acceptedAt?: Date;
}): Promise<ClaimedManagedPatientUploadSubmission | null> {
  if (
    !Number.isSafeInteger(input.byteCount) ||
    input.byteCount <= 0 ||
    input.byteCount > MANAGED_PATIENT_UPLOAD_LINK_MAX_BYTES
  ) {
    throw new RangeError("upload_link_submission_byte_count_invalid");
  }

  const now = new Date();
  const agreementAcceptedAt = input.acceptedAt ?? now;
  const submissionId = crypto.randomUUID();
  await db.insert(patientDocumentUploadSubmissions).values({
    id: submissionId,
    uploadLinkId: input.linkId,
    patientId: input.patientId,
    billingUserId: input.billingUserId,
    principalType: "anonymous_upload_link",
    agreementVersion: UPLOAD_LINK_AGREEMENT_VERSION,
    agreementAcceptedAt,
    agreementAcceptedIp: input.ipAddress ?? null,
    agreementAcceptedUserAgent: input.userAgent ?? null,
    byteCount: input.byteCount,
    status: "pending",
    documentId: null,
    failureCode: null,
    claimedAt: null,
    completedAt: null,
    createdAt: now,
    updatedAt: now,
  });

  const reachesUseLimit = sql`${patientDocumentUploadLinks.useCount} + 1 >= ${patientDocumentUploadLinks.maxUses}`;
  const reachesByteLimit = sql`${patientDocumentUploadLinks.usedBytes} + ${input.byteCount} >= ${patientDocumentUploadLinks.maxBytes}`;
  const [claimed] = await db
    .update(patientDocumentUploadLinks)
    .set({
      useCount: sql`${patientDocumentUploadLinks.useCount} + 1`,
      usedBytes: sql`${patientDocumentUploadLinks.usedBytes} + ${input.byteCount}`,
      status: sql`CASE WHEN ${reachesUseLimit} OR ${reachesByteLimit} THEN 'consumed' ELSE 'active' END`,
      consumedAt: sql`CASE WHEN ${reachesUseLimit} OR ${reachesByteLimit} THEN unixepoch() ELSE ${patientDocumentUploadLinks.consumedAt} END`,
      lastUsedAt: now,
      updatedAt: now,
    })
    .where(
      and(
        eq(patientDocumentUploadLinks.id, input.linkId),
        sql`EXISTS (SELECT 1 FROM user p JOIN user o ON o.id = p.proxy_owner_id
          WHERE p.id = ${patientDocumentUploadLinks.patientId} AND p.is_proxy = 1
          AND p.banned = 0 AND o.banned = 0 AND o.id = ${patientDocumentUploadLinks.caregiverId})`,
        eq(patientDocumentUploadLinks.patientId, input.patientId),
        eq(patientDocumentUploadLinks.caregiverId, input.billingUserId),
        eq(patientDocumentUploadLinks.status, "active"),
        gt(patientDocumentUploadLinks.expiresAt, now),
        lt(
          patientDocumentUploadLinks.useCount,
          patientDocumentUploadLinks.maxUses,
        ),
        lte(
          sql`${patientDocumentUploadLinks.usedBytes} + ${input.byteCount}`,
          patientDocumentUploadLinks.maxBytes,
        ),
      ),
    )
    .returning({ id: patientDocumentUploadLinks.id });

  if (!claimed) {
    await db
      .update(patientDocumentUploadSubmissions)
      .set({
        status: "rejected",
        failureCode: "upload_link_unavailable",
        updatedAt: new Date(),
      })
      .where(eq(patientDocumentUploadSubmissions.id, submissionId));
    await retireStaleManagedPatientUploadLinks({ linkId: input.linkId });
    return null;
  }

  await db
    .update(patientDocumentUploadSubmissions)
    .set({ status: "claimed", claimedAt: now, updatedAt: now })
    .where(eq(patientDocumentUploadSubmissions.id, submissionId));

  return {
    id: submissionId,
    linkId: input.linkId,
    byteCount: input.byteCount,
  };
}

export async function completeManagedPatientUploadLinkSubmission(input: {
  submissionId: string;
  documentId: string;
}): Promise<void> {
  const now = new Date();
  await db
    .update(patientDocumentUploadSubmissions)
    .set({
      status: "completed",
      documentId: input.documentId,
      completedAt: now,
      failureCode: null,
      updatedAt: now,
    })
    .where(
      and(
        eq(patientDocumentUploadSubmissions.id, input.submissionId),
        eq(patientDocumentUploadSubmissions.status, "claimed"),
      ),
    );
}

export async function failManagedPatientUploadLinkSubmission(input: {
  submissionId: string;
  failureCode: string;
}): Promise<void> {
  const now = new Date();
  await db
    .update(patientDocumentUploadSubmissions)
    .set({
      status: "failed",
      failureCode: input.failureCode.slice(0, 120),
      updatedAt: now,
    })
    .where(
      and(
        eq(patientDocumentUploadSubmissions.id, input.submissionId),
        eq(patientDocumentUploadSubmissions.status, "claimed"),
      ),
    );
}

export async function parseManagedPatientPublicUploadFormData(
  request: Request,
): Promise<FormData> {
  const contentType = request.headers.get("content-type");
  if (!contentType?.toLowerCase().startsWith("multipart/form-data")) {
    throw new ManagedPatientPublicUploadRequestError(
      "A multipart upload body is required.",
      400,
    );
  }

  const declaredLength = parseContentLength(
    request.headers.get("content-length"),
  );
  if (declaredLength > MANAGED_PATIENT_UPLOAD_REQUEST_MAX_BYTES) {
    throw new ManagedPatientPublicUploadRequestError(
      "The public upload request is too large.",
      413,
    );
  }
  if (!request.body) {
    throw new ManagedPatientPublicUploadRequestError(
      "A multipart upload body is required.",
      400,
    );
  }

  const reader = request.body.getReader();
  const chunks: Uint8Array<ArrayBuffer>[] = [];
  let totalBytes = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      totalBytes += value.byteLength;
      if (totalBytes > MANAGED_PATIENT_UPLOAD_REQUEST_MAX_BYTES) {
        await reader.cancel("public_upload_request_too_large");
        throw new ManagedPatientPublicUploadRequestError(
          "The public upload request is too large.",
          413,
        );
      }
      const chunk = new Uint8Array(value.byteLength);
      chunk.set(value);
      chunks.push(chunk);
    }
  } finally {
    reader.releaseLock();
  }

  const body = new Uint8Array(totalBytes);
  let offset = 0;
  for (const chunk of chunks) {
    body.set(chunk, offset);
    offset += chunk.byteLength;
  }
  const replay = new Response(body, {
    headers: { "content-type": contentType },
  });
  try {
    return await replay.formData();
  } catch {
    throw new ManagedPatientPublicUploadRequestError(
      "The multipart upload body is malformed.",
      400,
    );
  }
}

function parseContentLength(value: string | null): number {
  if (value === null) return 0;
  const parsed = Number(value);
  if (!Number.isSafeInteger(parsed) || parsed < 0) {
    throw new ManagedPatientPublicUploadRequestError(
      "The upload request length is invalid.",
      400,
    );
  }
  return parsed;
}

async function retireStaleManagedPatientUploadLinks(scope: {
  caregiverId?: string;
  patientId?: string;
  tokenHash?: string;
  linkId?: string;
}): Promise<void> {
  const now = new Date();
  const predicates = [eq(patientDocumentUploadLinks.status, "active")];
  if (scope.caregiverId) {
    predicates.push(
      eq(patientDocumentUploadLinks.caregiverId, scope.caregiverId),
    );
  }
  if (scope.patientId) {
    predicates.push(eq(patientDocumentUploadLinks.patientId, scope.patientId));
  }
  if (scope.tokenHash) {
    predicates.push(eq(patientDocumentUploadLinks.tokenHash, scope.tokenHash));
  }
  if (scope.linkId) {
    predicates.push(eq(patientDocumentUploadLinks.id, scope.linkId));
  }

  await db
    .update(patientDocumentUploadLinks)
    .set({ status: "expired", updatedAt: now })
    .where(and(...predicates, lte(patientDocumentUploadLinks.expiresAt, now)));

  await db
    .update(patientDocumentUploadLinks)
    .set({ status: "consumed", consumedAt: now, updatedAt: now })
    .where(
      and(
        ...predicates,
        or(
          gte(
            patientDocumentUploadLinks.useCount,
            patientDocumentUploadLinks.maxUses,
          ),
          gte(
            patientDocumentUploadLinks.usedBytes,
            patientDocumentUploadLinks.maxBytes,
          ),
        ),
      ),
    );
}

function resolveUploadLinkLimits(input: {
  expiresInMs?: number;
  maxUses?: number;
  maxBytes?: number;
}) {
  const expiresInMs = input.expiresInMs ?? MANAGED_PATIENT_UPLOAD_LINK_TTL_MS;
  const maxUses = input.maxUses ?? MANAGED_PATIENT_UPLOAD_LINK_MAX_USES;
  const maxBytes = input.maxBytes ?? MANAGED_PATIENT_UPLOAD_LINK_MAX_BYTES;

  if (
    !Number.isSafeInteger(expiresInMs) ||
    expiresInMs < MIN_UPLOAD_LINK_TTL_MS ||
    expiresInMs > MANAGED_PATIENT_UPLOAD_LINK_TTL_MS
  ) {
    throw new RangeError("upload_link_expiry_invalid");
  }
  if (
    !Number.isSafeInteger(maxUses) ||
    maxUses < 1 ||
    maxUses > MAX_CONFIGURED_UPLOAD_LINK_USES
  ) {
    throw new RangeError("upload_link_max_uses_invalid");
  }
  if (
    !Number.isSafeInteger(maxBytes) ||
    maxBytes < 1 ||
    maxBytes > MANAGED_PATIENT_UPLOAD_LINK_MAX_BYTES
  ) {
    throw new RangeError("upload_link_max_bytes_invalid");
  }
  return { expiresInMs, maxUses, maxBytes };
}

export async function revokeManagedPatientUploadLink(input: {
  caregiverId: string;
  patientId: string;
  linkId: string;
}): Promise<void> {
  const now = new Date();
  await db
    .update(patientDocumentUploadLinks)
    .set({
      status: "revoked",
      revokedAt: now,
      revokedBy: input.caregiverId,
      updatedAt: now,
    })
    .where(
      and(
        eq(patientDocumentUploadLinks.id, input.linkId),
        sql`EXISTS (SELECT 1 FROM user p JOIN user o ON o.id = p.proxy_owner_id
          WHERE p.id = ${patientDocumentUploadLinks.patientId} AND p.is_proxy = 1
          AND p.banned = 0 AND o.banned = 0 AND o.id = ${patientDocumentUploadLinks.caregiverId})`,
        eq(patientDocumentUploadLinks.caregiverId, input.caregiverId),
        eq(patientDocumentUploadLinks.patientId, input.patientId),
        eq(patientDocumentUploadLinks.status, "active"),
      ),
    )
    .run();
}

async function findLatestLink(
  caregiverId: string,
  patientId: string,
  activeOnly = false,
): Promise<UploadLinkRow | null> {
  const predicates = [
    eq(patientDocumentUploadLinks.caregiverId, caregiverId),
    eq(patientDocumentUploadLinks.patientId, patientId),
  ];
  if (activeOnly) {
    predicates.push(eq(patientDocumentUploadLinks.status, "active"));
  }

  const [link] = await db
    .select()
    .from(patientDocumentUploadLinks)
    .where(and(...predicates))
    .orderBy(desc(patientDocumentUploadLinks.createdAt))
    .limit(1);

  return link ?? null;
}

function toCaregiverView(
  link: UploadLinkRow,
  url: string | null,
): CaregiverUploadLinkView {
  return {
    id: link.id,
    patientId: link.patientId,
    status: link.status,
    url,
    tokenHint: link.tokenHint,
    expiresAt: link.expiresAt,
    maxUses: link.maxUses,
    useCount: link.useCount,
    maxBytes: link.maxBytes,
    usedBytes: link.usedBytes,
    lastUsedAt: link.lastUsedAt,
    consumedAt: link.consumedAt,
    revokedAt: link.revokedAt,
    createdAt: link.createdAt,
  };
}

function buildUploadUrl(token: string, origin?: string): string {
  const path = `/upload/managed-patient/${encodeURIComponent(token)}`;
  if (!origin) {
    return path;
  }
  return `${origin.replace(/\/$/, "")}${path}`;
}

function resolveLanguage(
  userLanguage: string | null,
  profileLanguage: string | null | undefined,
): LanguageCode {
  if (isLanguageCode(userLanguage)) {
    return userLanguage;
  }
  if (isLanguageCode(profileLanguage)) {
    return profileLanguage;
  }
  return DEFAULT_LANGUAGE;
}

function generateBearerToken(): string {
  const bytes = new Uint8Array(32);
  crypto.getRandomValues(bytes);
  return base64UrlEncode(bytes);
}

async function hashToken(token: string): Promise<string> {
  return sha256Hex(`managed-patient-upload-link:${token}`);
}

async function encryptToken(token: string, env: Env): Promise<string> {
  const nonce = new Uint8Array(12);
  crypto.getRandomValues(nonce);
  const key = await deriveTokenKey(env);
  const ciphertext = await crypto.subtle.encrypt(
    { name: "AES-GCM", iv: nonce },
    key,
    new TextEncoder().encode(token),
  );

  return JSON.stringify({
    v: 1,
    n: base64UrlEncode(nonce),
    c: base64UrlEncode(new Uint8Array(ciphertext)),
  });
}

async function decryptToken(ciphertext: string, env: Env): Promise<string> {
  const parsed = JSON.parse(ciphertext) as {
    v?: unknown;
    n?: unknown;
    c?: unknown;
  };
  if (
    parsed.v !== 1 ||
    typeof parsed.n !== "string" ||
    typeof parsed.c !== "string"
  ) {
    throw new Error("upload_link_token_ciphertext_invalid");
  }

  const key = await deriveTokenKey(env);
  const decrypted = await crypto.subtle.decrypt(
    { name: "AES-GCM", iv: base64UrlDecode(parsed.n) },
    key,
    base64UrlDecode(parsed.c),
  );
  return new TextDecoder().decode(decrypted);
}

async function deriveTokenKey(env: Env): Promise<CryptoKey> {
  const secret = env.BETTER_AUTH_SECRET;
  if (!secret) {
    throw new Error("upload_link_secret_missing");
  }

  const digest = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(secret),
  );
  return crypto.subtle.importKey("raw", digest, "AES-GCM", false, [
    "encrypt",
    "decrypt",
  ]);
}

function base64UrlEncode(bytes: Uint8Array): string {
  let binary = "";
  for (const byte of bytes) {
    binary += String.fromCharCode(byte);
  }
  return btoa(binary)
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
}

function base64UrlDecode(value: string): Uint8Array<ArrayBuffer> {
  const padded = value.padEnd(
    value.length + ((4 - (value.length % 4)) % 4),
    "=",
  );
  const binary = atob(padded.replace(/-/g, "+").replace(/_/g, "/"));
  const bytes = new Uint8Array(new ArrayBuffer(binary.length));
  for (let index = 0; index < binary.length; index += 1) {
    bytes[index] = binary.charCodeAt(index);
  }
  return bytes;
}
