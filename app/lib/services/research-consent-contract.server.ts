import { sha256Hex } from "~/lib/crypto/hash";
import type { patientConsents } from "~/lib/database/schema";
import type { ConsentReceipt } from "./data-marketplace.server";
import { DataExportError } from "./errors";

export const exportPolicy = {
  policyVersion: "structured_allowlist_v2",
  techniques: ["structured_allowlist", "date_shift"],
};

export function canonicalJsonStringify(value: unknown): string {
  return JSON.stringify(canonicalizeJson(value));
}

function canonicalizeJson(value: unknown): unknown {
  if (Array.isArray(value)) {
    return value.map(canonicalizeJson);
  }

  if (!value || typeof value !== "object") {
    return value;
  }

  const record = value as Record<string, unknown>;
  const sortedKeys = Object.keys(record).sort((a, b) => a.localeCompare(b));
  const normalized: Record<string, unknown> = {};
  for (const key of sortedKeys) {
    normalized[key] = canonicalizeJson(record[key]);
  }
  return normalized;
}

export async function requireExportReceipt(
  consent: typeof patientConsents.$inferSelect,
) {
  let metadata: {
    polarisConsentRevision?: string;
    polarisConsentReceipt?: ConsentReceipt;
    polarisConsentReceiptHash?: string;
  } | null;
  try {
    metadata = JSON.parse(consent.metadata ?? "null");
  } catch {
    throw new DataExportError("consent_required", 409);
  }
  const receipt = metadata?.polarisConsentReceipt;
  const hash = metadata?.polarisConsentReceiptHash;
  const revision = metadata?.polarisConsentRevision;
  if (
    !consent.consentGiven ||
    consent.revokedAt ||
    !receipt ||
    receipt.version !== 1 ||
    !receipt.offerDigest ||
    typeof receipt.campaign?.description !== "string" ||
    !receipt.compensation?.rewardType ||
    receipt.consentGiven !== true ||
    receipt.consentId !== consent.id ||
    receipt.campaign?.id !== consent.campaignId ||
    receipt.termsVersion !== consent.consentFormVersion ||
    canonicalJsonStringify(receipt.deidentification) !==
      canonicalJsonStringify(exportPolicy) ||
    receipt.compensation?.model !== "per_export" ||
    !Number.isSafeInteger(receipt.compensation.amountCents) ||
    receipt.compensation.amountCents < 0 ||
    !/^[A-Z]{3}$/.test(receipt.compensation.currency) ||
    typeof revision !== "string" ||
    !revision ||
    !hash ||
    hash !== (await sha256Hex(canonicalJsonStringify(receipt)))
  )
    throw new DataExportError("consent_required", 409);
  const {
    consentId: _id,
    consentGiven: _given,
    effectiveAt: _at,
    offerDigest,
    ...offer
  } = receipt;
  if (offerDigest !== (await sha256Hex(canonicalJsonStringify(offer))))
    throw new DataExportError("consent_required", 409);
  return { receipt, hash, revision };
}
