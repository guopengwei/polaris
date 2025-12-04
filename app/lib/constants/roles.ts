import { z } from "zod";

export const PENDING_USER_ROLE = "pending" as const;

export const USER_ROLE_VALUES = [
  "patient",
  "caregiver_support",
  "caregiver_family_doctor",
  "caregiver_oncologist",
  "admin",
] as const;

export const ALL_USER_ROLE_VALUES = [
  ...USER_ROLE_VALUES,
  PENDING_USER_ROLE,
] as const;

export const SIGN_UP_ROLE_VALUES = ["patient", "caregiver_support"] as const;

export const PATIENT_ROLE_VALUES = ["patient"] as const;
export const CAREGIVER_ROLE_VALUES = [
  "caregiver_support",
  "caregiver_family_doctor",
  "caregiver_oncologist",
] as const;
export const DEFAULT_CAREGIVER_USER_ROLE = CAREGIVER_ROLE_VALUES[0];

export type ActiveUserRole = (typeof USER_ROLE_VALUES)[number];
export type UserRole = (typeof ALL_USER_ROLE_VALUES)[number];
export type SignUpRole = (typeof SIGN_UP_ROLE_VALUES)[number];
export type PatientRole = (typeof PATIENT_ROLE_VALUES)[number];
export type CaregiverRole = (typeof CAREGIVER_ROLE_VALUES)[number];

export type RolePersona = "patient" | "caregiver" | "admin";

export const ROLE_PERSONA_MAP: Record<ActiveUserRole, RolePersona> = {
  patient: "patient",
  caregiver_support: "caregiver",
  caregiver_family_doctor: "caregiver",
  caregiver_oncologist: "caregiver",
  admin: "admin",
};

export const ROLE_LABELS: Record<SignUpRole, string> = {
  patient: "Patient or Family",
  caregiver_support: "Support Team",
};

export const ROLE_DESCRIPTIONS: Record<SignUpRole, string> = {
  patient:
    "I’m living with cancer or helping my family manage our treatment journey.",
  caregiver_support:
    "I’m part of the patient’s support network — family, friends, or care professionals.",
};

export const ROLE_DISPLAY_LABELS: Record<ActiveUserRole, string> = {
  patient: "Patient or Family Member",
  caregiver_support: "Support Team",
  caregiver_family_doctor: "Family Doctor",
  caregiver_oncologist: "Oncologist",
  admin: "Administrator",
};

export const userRoleSchema = z.enum(ALL_USER_ROLE_VALUES);
export const signUpRoleSchema = z.enum(SIGN_UP_ROLE_VALUES);

export function isCaregiverRole(role: unknown): role is CaregiverRole {
  return (
    typeof role === "string" &&
    isValidUserRole(role) &&
    ROLE_PERSONA_MAP[role as ActiveUserRole] === "caregiver"
  );
}

export function getRolePersona(role: UserRole): RolePersona {
  return isValidUserRole(role)
    ? ROLE_PERSONA_MAP[role]
    : ROLE_PERSONA_MAP.patient;
}

export function isPatientRole(role: unknown): role is PatientRole {
  return (
    typeof role === "string" &&
    isValidUserRole(role) &&
    ROLE_PERSONA_MAP[role as ActiveUserRole] === "patient"
  );
}

export function isAdminRole(role: unknown): role is "admin" {
  return role === "admin";
}

export const SIGN_UP_ROLE_OPTIONS = SIGN_UP_ROLE_VALUES.map((value) => ({
  value,
  label: ROLE_LABELS[value],
  description: ROLE_DESCRIPTIONS[value],
  persona: ROLE_PERSONA_MAP[value],
}));

export function isValidUserRole(role: unknown): role is ActiveUserRole {
  return (
    typeof role === "string" &&
    USER_ROLE_VALUES.includes(role as ActiveUserRole)
  );
}

export function isSignUpRole(role: unknown): role is SignUpRole {
  return (
    typeof role === "string" && SIGN_UP_ROLE_VALUES.includes(role as SignUpRole)
  );
}

export function isPendingUserRole(
  role: unknown,
): role is typeof PENDING_USER_ROLE {
  return role === PENDING_USER_ROLE;
}

export function toCareRole(role: unknown): "patient" | "caregiver" {
  return isCaregiverRole(role) ? "caregiver" : "patient";
}

export function getRoleDisplayName(role: UserRole): string {
  if (isValidUserRole(role)) {
    return ROLE_DISPLAY_LABELS[role];
  }
  return ROLE_DISPLAY_LABELS.patient;
}

export function mapCarePersonaToUserRole(
  persona: "patient" | "caregiver",
): ActiveUserRole {
  return persona === "caregiver" ? DEFAULT_CAREGIVER_USER_ROLE : "patient";
}

export const CAREGIVER_PERMISSION_ROLES = ["view", "manage"] as const;
export type CaregiverPermissionRole =
  (typeof CAREGIVER_PERMISSION_ROLES)[number];
export type CaregiverPermissionRoleInput = CaregiverPermissionRole | "edit";

export type CaregiverPermissionConfig = {
  label: string;
  description: string;
  capabilities: {
    documents: "read" | "write";
    messages: "read" | "write";
    tasks: "read" | "write";
    audit: "read" | "write";
  };
};

export const caregiverPermissionConfig: Record<
  CaregiverPermissionRole,
  CaregiverPermissionConfig
> = {
  view: {
    label: "View Only",
    description:
      "Can review documents, tasks, and messages but cannot make changes.",
    capabilities: {
      documents: "read",
      messages: "read",
      tasks: "read",
      audit: "read",
    },
  },
  manage: {
    label: "Can Manage",
    description:
      "Full access to send messages, update tasks, upload documents, and manage permissions.",
    capabilities: {
      documents: "write",
      messages: "write",
      tasks: "write",
      audit: "read",
    },
  },
};

export function normalizeCaregiverPermissionRole(
  role: CaregiverPermissionRoleInput,
): CaregiverPermissionRole {
  if (role === "edit") {
    return "manage";
  }
  return role;
}

export function getCaregiverPermissionConfig(
  role: CaregiverPermissionRoleInput,
): CaregiverPermissionConfig {
  return caregiverPermissionConfig[normalizeCaregiverPermissionRole(role)];
}

export function canManageDocuments(
  role: CaregiverPermissionRoleInput,
): boolean {
  return (
    caregiverPermissionConfig[normalizeCaregiverPermissionRole(role)]
      .capabilities.documents === "write"
  );
}

export function canManageMessages(role: CaregiverPermissionRoleInput): boolean {
  return (
    caregiverPermissionConfig[normalizeCaregiverPermissionRole(role)]
      .capabilities.messages === "write"
  );
}

export function canManageTasks(role: CaregiverPermissionRoleInput): boolean {
  return (
    caregiverPermissionConfig[normalizeCaregiverPermissionRole(role)]
      .capabilities.tasks === "write"
  );
}
