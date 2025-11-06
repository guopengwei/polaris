import { z } from "zod";

export const USER_ROLE_VALUES = [
  "patient",
  "caregiver_support",
  "caregiver_family_doctor",
  "caregiver_oncologist",
  "admin",
] as const;

export const SIGN_UP_ROLE_VALUES = [
  "patient",
  "caregiver_support",
  "caregiver_family_doctor",
  "caregiver_oncologist",
] as const;

export const PATIENT_ROLE_VALUES = ["patient"] as const;
export const CAREGIVER_ROLE_VALUES = [
  "caregiver_support",
  "caregiver_family_doctor",
  "caregiver_oncologist",
] as const;
export const DEFAULT_CAREGIVER_USER_ROLE = CAREGIVER_ROLE_VALUES[0];

export type UserRole = (typeof USER_ROLE_VALUES)[number];
export type SignUpRole = (typeof SIGN_UP_ROLE_VALUES)[number];
export type PatientRole = (typeof PATIENT_ROLE_VALUES)[number];
export type CaregiverRole = (typeof CAREGIVER_ROLE_VALUES)[number];

export type RolePersona = "patient" | "caregiver" | "admin";

export const ROLE_PERSONA_MAP: Record<UserRole, RolePersona> = {
  patient: "patient",
  caregiver_support: "caregiver",
  caregiver_family_doctor: "caregiver",
  caregiver_oncologist: "caregiver",
  admin: "admin",
};

export const ROLE_LABELS: Record<SignUpRole, string> = {
  patient: "Patient or Family Member",
  caregiver_support: "Support Team Member",
  caregiver_family_doctor: "Family Doctor / PCP",
  caregiver_oncologist: "Oncologist or Specialist",
};

export const ROLE_DESCRIPTIONS: Record<SignUpRole, string> = {
  patient:
    "I’m living with cancer or helping a loved one manage their care directly.",
  caregiver_support:
    "I’m part of the patient’s support network (nurse, navigator, care coordinator, etc.).",
  caregiver_family_doctor:
    "I’m a family or primary care doctor partnering with the patient on their care.",
  caregiver_oncologist:
    "I’m an oncologist or specialist overseeing treatment and outcomes.",
};

export const ROLE_DISPLAY_LABELS: Record<UserRole, string> = {
  patient: "Patient or Family Member",
  caregiver_support: "Support Team Caregiver",
  caregiver_family_doctor: "Family Doctor",
  caregiver_oncologist: "Oncologist",
  admin: "Administrator",
};

export const userRoleSchema = z.enum(USER_ROLE_VALUES);
export const signUpRoleSchema = z.enum(SIGN_UP_ROLE_VALUES);

export function isCaregiverRole(role: unknown): role is CaregiverRole {
  return (
    typeof role === "string" &&
    ROLE_PERSONA_MAP[role as UserRole] === "caregiver"
  );
}

export function getRolePersona(role: UserRole): RolePersona {
  return ROLE_PERSONA_MAP[role];
}

export function isPatientRole(role: unknown): role is PatientRole {
  return (
    typeof role === "string" && ROLE_PERSONA_MAP[role as UserRole] === "patient"
  );
}

export const SIGN_UP_ROLE_OPTIONS = SIGN_UP_ROLE_VALUES.map((value) => ({
  value,
  label: ROLE_LABELS[value],
  description: ROLE_DESCRIPTIONS[value],
  persona: ROLE_PERSONA_MAP[value],
}));

export function isValidUserRole(role: unknown): role is UserRole {
  return (
    typeof role === "string" && USER_ROLE_VALUES.includes(role as UserRole)
  );
}

export function isSignUpRole(role: unknown): role is SignUpRole {
  return (
    typeof role === "string" && SIGN_UP_ROLE_VALUES.includes(role as SignUpRole)
  );
}

export function toCareRole(role: unknown): "patient" | "caregiver" {
  return isCaregiverRole(role) ? "caregiver" : "patient";
}

export function getRoleDisplayName(role: UserRole): string {
  return ROLE_DISPLAY_LABELS[role] ?? role;
}

export function mapCarePersonaToUserRole(
  persona: "patient" | "caregiver",
): UserRole {
  return persona === "caregiver" ? DEFAULT_CAREGIVER_USER_ROLE : "patient";
}
