const STAGING_DISABLED_CREDENTIAL_PREFIX = "staging-disabled";

export function normalizeProviderCredential(
  value: string | undefined,
  environment: string | undefined,
): string {
  if (
    environment === "staging" &&
    value?.startsWith(STAGING_DISABLED_CREDENTIAL_PREFIX)
  ) {
    return "";
  }
  return value ?? "";
}
