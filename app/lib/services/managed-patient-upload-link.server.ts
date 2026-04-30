import type { Env } from "@workers/shared/bindings";
import { and, desc, eq, isNull } from "drizzle-orm";
import { sha256Hex } from "~/lib/crypto/hash";
import { db } from "~/lib/database/db.server";
import {
  patientDocumentUploadLinks,
  patientProfiles,
  user,
} from "~/lib/database/schema";
import { DEFAULT_LANGUAGE, isLanguageCode } from "~/lib/i18n/config";
import type { LanguageCode } from "~/lib/i18n/types";

export const UPLOAD_LINK_AGREEMENT_VERSION = "patient-upload-link-v1";

type UploadLinkRow = typeof patientDocumentUploadLinks.$inferSelect;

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
  caregiverName: string;
  billingUserId: string;
  agreementAccepted: boolean;
  agreementVersion: string | null;
  agreementAcceptedAt: Date | null;
  language: LanguageCode;
};

export async function createOrGetManagedPatientUploadLink(input: {
  caregiverId: string;
  patientId: string;
  env: Env;
  origin?: string;
}): Promise<CaregiverUploadLinkView & { token: string }> {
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
        eq(patientDocumentUploadLinks.status, "active"),
      ),
    )
    .limit(1);

  if (!row) {
    return null;
  }

  const [caregiver] = await db
    .select({ name: user.name })
    .from(user)
    .where(eq(user.id, row.link.caregiverId))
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
    agreementAccepted: row.link.agreementAcceptedAt != null,
    agreementVersion: row.link.agreementVersion,
    agreementAcceptedAt: row.link.agreementAcceptedAt,
    language,
  };
}

export async function acceptManagedPatientUploadLinkAgreement(input: {
  linkId: string;
  ipAddress?: string | null;
  userAgent?: string | null;
}): Promise<void> {
  const now = new Date();
  await db
    .update(patientDocumentUploadLinks)
    .set({
      agreementVersion: UPLOAD_LINK_AGREEMENT_VERSION,
      agreementAcceptedAt: now,
      agreementAcceptedIp: input.ipAddress ?? null,
      agreementAcceptedUserAgent: input.userAgent ?? null,
      updatedAt: now,
    })
    .where(
      and(
        eq(patientDocumentUploadLinks.id, input.linkId),
        eq(patientDocumentUploadLinks.status, "active"),
        isNull(patientDocumentUploadLinks.agreementAcceptedAt),
      ),
    )
    .run();
}

export async function markManagedPatientUploadLinkUsed(
  linkId: string,
): Promise<void> {
  const now = new Date();
  await db
    .update(patientDocumentUploadLinks)
    .set({
      lastUsedAt: now,
      updatedAt: now,
    })
    .where(
      and(
        eq(patientDocumentUploadLinks.id, linkId),
        eq(patientDocumentUploadLinks.status, "active"),
      ),
    )
    .run();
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
    agreementAcceptedAt: link.agreementAcceptedAt,
    lastUsedAt: link.lastUsedAt,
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
