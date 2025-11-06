import {
  type CaregiverRole,
  isCaregiverRole,
  isPatientRole,
  isValidUserRole,
  type UserRole,
} from "~/lib/constants/roles";
import { hasCaregiverAccess } from "~/lib/services/caregiver-access.server";

/**
 * Assert that the user is a patient.
 * Throws an error if the user is not a patient.
 */
export function assertPatient(user: {
  id: string;
  role: unknown;
}): asserts user is {
  id: string;
  role: "patient";
} {
  if (!isPatientRole(user.role)) {
    throw new Error("This action is only available to patients.");
  }
}

/**
 * Assert that the user is a caregiver.
 * Throws an error if the user is not a caregiver.
 */
export function assertCaregiver(user: {
  id: string;
  role: unknown;
}): asserts user is { id: string; role: CaregiverRole } {
  if (!isCaregiverRole(user.role)) {
    throw new Error("This action is only available to caregivers.");
  }
}

/**
 * Assert that the user is an admin.
 * Throws an error if the user is not an admin.
 */
export function assertAdmin(user: {
  id: string;
  role: string;
}): asserts user is { id: string; role: "admin" } {
  if (user.role !== "admin") {
    throw new Error("This action requires administrator privileges.");
  }
}

/**
 * Assert that a caregiver has accepted access to a patient's data.
 * Throws an error if the caregiver does not have access.
 */
export async function assertCaregiverWithAccess({
  caregiverId,
  patientId,
}: {
  caregiverId: string;
  patientId: string;
}): Promise<void> {
  const hasAccess = await hasCaregiverAccess({ patientId, caregiverId });
  if (!hasAccess) {
    throw new Error("You do not have access to this patient's data.");
  }
}

/**
 * Assert that the user has access to the patient's data.
 * The user must be either:
 * - The patient themselves
 * - A caregiver with accepted access
 * - An admin
 */
export async function assertPatientDataAccess({
  userId,
  userRole,
  patientId,
}: {
  userId: string;
  userRole: unknown;
  patientId: string;
}): Promise<void> {
  const normalizedRole: UserRole = isValidUserRole(userRole)
    ? userRole
    : "patient";

  // Admins have access to all data
  if (normalizedRole === "admin") {
    return;
  }

  // Patients have access to their own data
  if (isPatientRole(normalizedRole) && userId === patientId) {
    return;
  }

  // Caregivers need accepted access
  if (isCaregiverRole(normalizedRole)) {
    const hasAccess = await hasCaregiverAccess({
      patientId,
      caregiverId: userId,
    });
    if (hasAccess) {
      return;
    }
  }

  throw new Error("You do not have permission to access this patient's data.");
}

/**
 * Check if the user can access a patient's data without throwing.
 * Returns true if the user has access, false otherwise.
 */
export async function canAccessPatientData({
  userId,
  userRole,
  patientId,
}: {
  userId: string;
  userRole: unknown;
  patientId: string;
}): Promise<boolean> {
  try {
    await assertPatientDataAccess({ userId, userRole, patientId });
    return true;
  } catch {
    return false;
  }
}
