import { eq } from "drizzle-orm";

import { db } from "~/lib/database/db.server";
import { patientProfiles } from "~/lib/database/schema";
import { DEFAULT_LANGUAGE, isLanguageCode } from "~/lib/i18n/config";
import type { LanguageCode } from "~/lib/i18n/types";

/**
 * Get a patient's stored preferred language for AI-generated content.
 * Returns null when no preference is set or the stored value is invalid.
 */
export async function getPatientLanguagePreference(
  patientId: string,
): Promise<LanguageCode | null> {
  const profile = await db.query.patientProfiles.findFirst({
    where: eq(patientProfiles.patientId, patientId),
    columns: { preferredLanguage: true },
  });

  const storedLanguage = profile?.preferredLanguage;
  if (storedLanguage && isLanguageCode(storedLanguage)) {
    return storedLanguage;
  }

  return null;
}

/**
 * Get a patient's preferred language for AI-generated content.
 * Falls back to "en" if no preference is set or the stored value is invalid.
 */
export async function getPatientLanguage(
  patientId: string,
): Promise<LanguageCode> {
  const profile = await db.query.patientProfiles.findFirst({
    where: eq(patientProfiles.patientId, patientId),
    columns: { preferredLanguage: true },
  });

  const storedLanguage = profile?.preferredLanguage;

  if (storedLanguage && isLanguageCode(storedLanguage)) {
    return storedLanguage;
  }

  return DEFAULT_LANGUAGE;
}

/**
 * Update a patient's preferred language for AI-generated content.
 */
export async function setPatientLanguage(
  patientId: string,
  language: LanguageCode,
): Promise<void> {
  const now = new Date();
  await db
    .insert(patientProfiles)
    .values({
      patientId,
      preferredLanguage: language,
      createdAt: now,
      updatedAt: now,
    })
    .onConflictDoUpdate({
      target: patientProfiles.patientId,
      set: {
        preferredLanguage: language,
        updatedAt: now,
      },
    });
}

/**
 * Get or create a patient's preferred language.
 * If no profile exists, returns the default language.
 */
export async function getOrCreatePatientLanguage(
  patientId: string,
  defaultLanguage: LanguageCode = DEFAULT_LANGUAGE,
): Promise<LanguageCode> {
  const profile = await db.query.patientProfiles.findFirst({
    where: eq(patientProfiles.patientId, patientId),
    columns: { preferredLanguage: true },
  });

  if (profile?.preferredLanguage && isLanguageCode(profile.preferredLanguage)) {
    return profile.preferredLanguage;
  }

  await setPatientLanguage(patientId, defaultLanguage);
  return defaultLanguage;
}
