import { getRuntimeEnv } from "@workers/shared/bindings";
import { createCookie } from "react-router";
import type { SignUpRole } from "~/lib/constants/roles";

export type OnboardingIntent = "patient" | "caregiver" | "clinician";

function getOnboardingIntentCookie() {
  const env = getRuntimeEnv();
  if (!env.BETTER_AUTH_SECRET) throw new Error("auth_cookie_secret_missing");
  return createCookie("__polaris_onboarding_intent", {
    httpOnly: true,
    maxAge: 30 * 60,
    path: "/",
    sameSite: "lax",
    secure:
      (env as Env & { ENVIRONMENT?: string }).ENVIRONMENT !== "development",
    secrets: [env.BETTER_AUTH_SECRET],
  });
}

export function isOnboardingIntent(value: unknown): value is OnboardingIntent {
  return value === "patient" || value === "caregiver" || value === "clinician";
}

export function serializeOnboardingIntent(intent: OnboardingIntent) {
  return getOnboardingIntentCookie().serialize(intent);
}

export async function readOnboardingIntent(request: Request) {
  const value = await getOnboardingIntentCookie().parse(
    request.headers.get("cookie"),
  );
  return isOnboardingIntent(value) ? value : null;
}

export function clearOnboardingIntent() {
  return getOnboardingIntentCookie().serialize("", { maxAge: 0 });
}

export function onboardingIntentRole(
  intent: OnboardingIntent | null,
): SignUpRole | null {
  if (intent === "patient") return "patient";
  if (intent === "caregiver" || intent === "clinician") {
    return "caregiver_support";
  }
  return null;
}
