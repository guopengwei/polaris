import { and, count, desc, eq } from "drizzle-orm";
import type { z } from "zod";
import { MAX_PROXY_PATIENTS_PER_CAREGIVER } from "~/lib/constants/proxy";
import { db } from "~/lib/database/db.server";
import { patientProfiles, user } from "~/lib/database/schema";
import {
  createProxyPatientSchema,
  updateProxyPatientProfileSchema,
} from "~/lib/validations/proxy";

export {
  MAX_PROXY_PATIENTS_PER_CAREGIVER,
  createProxyPatientSchema,
  updateProxyPatientProfileSchema,
};

export type ProxyContext = {
  proxyPatient: typeof user.$inferSelect;
  billingUserId: string;
};

export type CreateProxyPatientInput = z.infer<
  typeof createProxyPatientSchema
> & {
  caregiverId: string;
};

export type UpdateProxyPatientProfileInput = z.infer<
  typeof updateProxyPatientProfileSchema
> & {
  caregiverId: string;
  proxyPatientId: string;
};

export type ProxyPatientErrorCode =
  | "proxy_patient_not_found"
  | "proxy_patient_invalid_target"
  | "proxy_patient_owner_missing"
  | "proxy_patient_access_denied"
  | "proxy_patient_limit_reached";

function normalizeOptional(value: string | undefined): string | null {
  const trimmed = value?.trim();
  return trimmed ? trimmed : null;
}

export async function resolveProxyContext(
  caregiverId: string,
  proxyPatientId: string,
): Promise<ProxyContext> {
  const proxyPatient = await db.query.user.findFirst({
    where: and(eq(user.id, proxyPatientId), eq(user.banned, false)),
  });

  if (!proxyPatient) {
    throw new Response("proxy_patient_not_found", { status: 404 });
  }

  if (!proxyPatient.isProxy) {
    throw new Response("proxy_patient_invalid_target", { status: 400 });
  }

  if (!proxyPatient.proxyOwnerId) {
    throw new Response("proxy_patient_owner_missing", { status: 400 });
  }

  if (proxyPatient.proxyOwnerId !== caregiverId) {
    throw new Response("proxy_patient_access_denied", {
      status: 403,
    });
  }

  return {
    proxyPatient,
    billingUserId: proxyPatient.proxyOwnerId,
  };
}

export async function resolveBillingUserId(patientId: string): Promise<string> {
  const targetUser = await db.query.user.findFirst({
    where: eq(user.id, patientId),
    columns: {
      isProxy: true,
      proxyOwnerId: true,
    },
  });

  if (targetUser?.isProxy && targetUser.proxyOwnerId) {
    return targetUser.proxyOwnerId;
  }

  return patientId;
}

/**
 * Lightweight lookup for proxy-patient name by primary key.
 * Call only after the current loader or action has validated ownership with
 * resolveProxyContext; parent loaders execute concurrently and are not an
 * authorization boundary for child routes.
 */
export async function getProxyPatientName(
  proxyPatientId: string,
): Promise<string | null> {
  const row = await db.query.user.findFirst({
    where: eq(user.id, proxyPatientId),
    columns: { name: true },
  });
  return row?.name ?? null;
}

export async function getProxyPatients(caregiverId: string) {
  return db.query.user.findMany({
    where: and(
      eq(user.isProxy, true),
      eq(user.proxyOwnerId, caregiverId),
      eq(user.banned, false),
    ),
    orderBy: (table, { desc: orderDesc }) => [orderDesc(table.createdAt)],
  });
}

export async function getProxyPatientsWithProfiles(caregiverId: string) {
  return db
    .select({
      id: user.id,
      name: user.name,
      email: user.email,
      preferredLanguage: user.preferredLanguage,
      createdAt: user.createdAt,
      updatedAt: user.updatedAt,
      preferredName: patientProfiles.preferredName,
      dateOfBirth: patientProfiles.dateOfBirth,
      primaryDiagnosis: patientProfiles.primaryDiagnosis,
      diagnosisStage: patientProfiles.diagnosisStage,
    })
    .from(user)
    .leftJoin(patientProfiles, eq(patientProfiles.patientId, user.id))
    .where(
      and(
        eq(user.isProxy, true),
        eq(user.proxyOwnerId, caregiverId),
        eq(user.banned, false),
      ),
    )
    .orderBy(desc(user.createdAt));
}

export async function createProxyPatient({
  caregiverId,
  name,
  dateOfBirth,
  primaryDiagnosis,
  diagnosisStage,
  preferredLanguage,
}: CreateProxyPatientInput): Promise<string> {
  const existingProxyPatients = await getProxyPatients(caregiverId);
  if (existingProxyPatients.length >= MAX_PROXY_PATIENTS_PER_CAREGIVER) {
    throw new Response("proxy_patient_limit_reached", { status: 429 });
  }

  const proxyPatientId = crypto.randomUUID();
  const now = new Date();
  const normalizedName = name.trim();
  const normalizedLanguage = normalizeOptional(preferredLanguage);

  await db.batch([
    db.insert(user).values({
      id: proxyPatientId,
      name: normalizedName,
      email: `proxy-${proxyPatientId}@proxy.polaris.internal`,
      emailVerified: false,
      image: null,
      role: "patient",
      preferredLanguage: normalizedLanguage,
      isProxy: true,
      proxyOwnerId: caregiverId,
      banned: false,
      banReason: null,
      banExpires: null,
      createdAt: now,
      updatedAt: now,
    }),
    db.insert(patientProfiles).values({
      patientId: proxyPatientId,
      preferredName: normalizedName,
      preferredLanguage: normalizedLanguage,
      dateOfBirth: normalizeOptional(dateOfBirth),
      primaryDiagnosis: normalizeOptional(primaryDiagnosis),
      diagnosisStage: normalizeOptional(diagnosisStage),
      createdAt: now,
      updatedAt: now,
    }),
  ]);

  // Post-insert count check to guard against TOCTOU race conditions.
  // If concurrent requests both passed the pre-check, this catches the overshoot.
  const rows = await db
    .select({ total: count() })
    .from(user)
    .where(
      and(
        eq(user.isProxy, true),
        eq(user.proxyOwnerId, caregiverId),
        eq(user.banned, false),
      ),
    );
  const total = rows[0]?.total ?? 0;

  if (total > MAX_PROXY_PATIENTS_PER_CAREGIVER) {
    // Roll back the just-inserted proxy patient by soft-deleting it.
    await db
      .update(user)
      .set({ banned: true, banReason: "limit_exceeded", updatedAt: new Date() })
      .where(eq(user.id, proxyPatientId));
    throw new Response("proxy_patient_limit_reached", { status: 429 });
  }

  return proxyPatientId;
}

export async function deleteProxyPatient(
  caregiverId: string,
  proxyPatientId: string,
): Promise<void> {
  await resolveProxyContext(caregiverId, proxyPatientId);

  await db
    .update(user)
    .set({
      banned: true,
      banReason: "proxy_deleted",
      banExpires: null,
      updatedAt: new Date(),
    })
    .where(eq(user.id, proxyPatientId));
}

export async function updateProxyPatientProfile({
  caregiverId,
  proxyPatientId,
  name,
  dateOfBirth,
  primaryDiagnosis,
  diagnosisStage,
}: UpdateProxyPatientProfileInput): Promise<void> {
  await resolveProxyContext(caregiverId, proxyPatientId);

  const now = new Date();
  const normalizedName = name.trim();

  await db.batch([
    db
      .update(user)
      .set({
        name: normalizedName,
        updatedAt: now,
      })
      .where(eq(user.id, proxyPatientId)),
    db
      .insert(patientProfiles)
      .values({
        patientId: proxyPatientId,
        preferredName: normalizedName,
        dateOfBirth: normalizeOptional(dateOfBirth),
        primaryDiagnosis: normalizeOptional(primaryDiagnosis),
        diagnosisStage: normalizeOptional(diagnosisStage),
        createdAt: now,
        updatedAt: now,
      })
      .onConflictDoUpdate({
        target: patientProfiles.patientId,
        set: {
          preferredName: normalizedName,
          dateOfBirth: normalizeOptional(dateOfBirth),
          primaryDiagnosis: normalizeOptional(primaryDiagnosis),
          diagnosisStage: normalizeOptional(diagnosisStage),
          updatedAt: now,
        },
      }),
  ]);
}

export async function softDeleteOwnedProxyPatients(
  caregiverId: string,
  banReason: "owner_deleted" | "proxy_deleted" = "owner_deleted",
): Promise<void> {
  await db
    .update(user)
    .set({
      banned: true,
      banReason,
      banExpires: null,
      updatedAt: new Date(),
    })
    .where(and(eq(user.isProxy, true), eq(user.proxyOwnerId, caregiverId)));
}
