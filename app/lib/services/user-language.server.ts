import { eq } from "drizzle-orm";

import { db } from "~/lib/database/db.server";
import { patientProfiles, user } from "~/lib/database/schema";
import { DEFAULT_LANGUAGE, isLanguageCode } from "~/lib/i18n/config";
import type { LanguageCode } from "~/lib/i18n/types";

/**
 * Read account-level language preference for AI responses.
 *
 * Returns null when no valid preference is set.
 */
export async function getUserLanguagePreference(
  userId: string,
): Promise<LanguageCode | null> {
  const account = await db.query.user.findFirst({
    where: eq(user.id, userId),
    columns: { preferredLanguage: true },
  });

  const stored = account?.preferredLanguage;
  if (stored && isLanguageCode(stored)) {
    return stored;
  }

  return null;
}

/**
 * Resolve account language with legacy fallback to patient profile preference.
 */
export async function getUserLanguage(userId: string): Promise<LanguageCode> {
  const stored = await getUserLanguagePreference(userId);
  if (stored) {
    return stored;
  }

  // Legacy fallback while older patient profile values are still present.
  const profile = await db.query.patientProfiles.findFirst({
    where: eq(patientProfiles.patientId, userId),
    columns: { preferredLanguage: true },
  });
  const profileLanguage = profile?.preferredLanguage;

  if (profileLanguage && isLanguageCode(profileLanguage)) {
    return profileLanguage;
  }

  return DEFAULT_LANGUAGE;
}

/**
 * Persist account-level language preference.
 */
export async function setUserLanguage(
  userId: string,
  language: LanguageCode,
): Promise<void> {
  await db
    .update(user)
    .set({
      preferredLanguage: language,
      updatedAt: new Date(),
    })
    .where(eq(user.id, userId));
}
