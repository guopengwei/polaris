import { sha256Hex } from "~/lib/crypto/hash";
import type { PatientSnapshotMetadata } from "~/lib/documents/metadata-contracts";
import {
  PRIMARY_CONDITION_RESOLVER_VERSION,
  type PrimaryConditionSelection,
  type ResolvedConditionV3,
} from "./primary-condition";

type SnapshotConditionEvidence = NonNullable<
  PatientSnapshotMetadata["condition"]
>;

export async function toSnapshotConditionEvidence(
  selection: PrimaryConditionSelection | null,
): Promise<SnapshotConditionEvidence | null> {
  if (!selection) return null;
  const sourceDocumentIds =
    selection.selectionRule === "explicit_profile"
      ? []
      : [selection.documentId];
  const sourceJobIds =
    selection.selectionRule === "explicit_profile"
      ? []
      : [selection.sourceJobId];
  const conditionFingerprint = await sha256Hex(
    JSON.stringify({
      resolverVersion: PRIMARY_CONDITION_RESOLVER_VERSION,
      label: selection.label
        .normalize("NFKC")
        .toLocaleLowerCase("en-US")
        .trim(),
      selectionRule: selection.selectionRule,
      sourceDocumentIds,
      sourceJobIds,
    }),
  );
  const resolved: ResolvedConditionV3 = {
    label: selection.label,
    evidenceSource:
      selection.selectionRule === "explicit_profile"
        ? "profile"
        : selection.selectionRule === "oncology_primary_diagnosis_admin_v3"
          ? "admin_resolver"
          : "diagnosis_entity",
    selectionRule: selection.selectionRule,
    resolverVersion: PRIMARY_CONDITION_RESOLVER_VERSION,
    sourceDocumentIds,
    sourceJobIds,
    conditionFingerprint,
    ...(selection.selectionRule === "oncology_primary_diagnosis_admin_v3"
      ? {
          resolverModel: selection.resolverModel,
          resolverPromptVersion: selection.resolverPromptVersion,
          resolverConfidence: selection.resolverConfidence,
          resolvedByAdminUserId: selection.resolvedByAdminUserId,
          resolvedAt: selection.resolvedAt,
        }
      : {}),
  };
  if (selection.selectionRule === "explicit_profile") {
    return { ...resolved, source: "profile" };
  }
  return {
    ...resolved,
    source: "diagnosis_entity",
    sourceDocumentId: selection.documentId,
    sourceJobId: selection.sourceJobId,
  };
}
