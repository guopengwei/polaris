import { z } from "zod/v3";
import { appEnvironmentFields } from "./env-schema.generated";

const allowance = appEnvironmentFields.shape.FREE_TRIAL_CREDITS;

// Only an explicit numeric zero disables the allowance. Missing or malformed
// bindings retain the existing ledger fallback, using the manifest default.
const freeTrialCredits = z.preprocess(
  (value) => {
    if (typeof value === "number") return value;
    if (typeof value === "string" && value.trim() !== "") return value;
    return undefined;
  },
  allowance.catch(() => allowance.parse(undefined)),
);

export const billingConfigFields = appEnvironmentFields
  .pick({ CREDIT_PRICE_CENTS: true, FREE_TRIAL_CREDITS: true })
  .extend({ FREE_TRIAL_CREDITS: freeTrialCredits });

export function parseBillingConfig(raw: unknown) {
  return billingConfigFields.parse(raw);
}
