const ONCOLOGY_PRIMARY_TERMS =
  /\b(cancer|carcinoma|adenocarcinoma|sarcoma|lymphoma|leukemia|melanoma|myeloma|malignant|malignancy|neoplasm|oncology|tumou?r)\b|(?:癌|肿瘤|腫瘤|白血病|淋巴瘤|黑色素瘤|骨髓瘤)/giu;
const NON_PRIMARY_CONDITION_TERMS =
  /\b(secondary|metastatic|metastases|metastasis|history of|family history|screening|rule out|suspected|therapy|treatment)\b/giu;

export type PrimaryConditionEvidence = {
  label: string;
  documentId: string;
  sourceJobId: string;
};

export type PrimaryConditionSelection =
  | {
      label: string;
      selectionRule: "explicit_profile";
    }
  | (PrimaryConditionEvidence & {
      selectionRule: "oncology_primary_diagnosis_v1";
    })
  | (PrimaryConditionEvidence & {
      selectionRule: "broad_profile_oncology_evidence_v3";
    })
  | (PrimaryConditionEvidence & {
      selectionRule: "oncology_primary_diagnosis_admin_v3";
      resolverModel: string;
      resolverPromptVersion: number;
      resolverConfidence: number;
      resolvedByAdminUserId: string;
      resolvedAt: string;
    });

export const PRIMARY_CONDITION_RESOLVER_VERSION = 3;

export type ResolvedConditionV3 = {
  label: string;
  evidenceSource: "profile" | "diagnosis_entity" | "admin_resolver";
  selectionRule:
    | "explicit_profile"
    | "broad_profile_oncology_evidence_v3"
    | "oncology_primary_diagnosis_v1"
    | "oncology_primary_diagnosis_admin_v3";
  resolverVersion: 3;
  sourceDocumentIds: string[];
  sourceJobIds: string[];
  canonicalGuidelineId?: string;
  conditionFingerprint: string;
  resolverModel?: string;
  resolverPromptVersion?: number;
  resolverConfidence?: number;
  resolvedByAdminUserId?: string;
  resolvedAt?: string;
};

export type PrimaryConditionResolution =
  | {
      status: "resolved";
      selection: PrimaryConditionSelection;
    }
  | {
      status: "ambiguous";
      candidates: PrimaryConditionEvidence[];
    }
  | {
      status: "missing";
    };

export type AdminConditionResolutionDecision = {
  selectedLabel: string;
  confidence: number;
  evidenceDocumentIds: string[];
};

export function applyAdminConditionResolution(input: {
  candidates: PrimaryConditionEvidence[];
  decision: AdminConditionResolutionDecision;
  model: string;
  promptVersion: number;
  adminUserId: string;
  resolvedAt: string;
}): PrimaryConditionResolution {
  if (
    !Number.isFinite(input.decision.confidence) ||
    input.decision.confidence < 0.8 ||
    input.decision.confidence > 1
  ) {
    return { status: "ambiguous", candidates: input.candidates };
  }
  const selected = input.candidates.find(
    (candidate) =>
      normalizeTerminologySegment(candidate.label) ===
        normalizeTerminologySegment(input.decision.selectedLabel) &&
      input.decision.evidenceDocumentIds.includes(candidate.documentId),
  );
  if (!selected || !input.model.trim() || !input.adminUserId.trim()) {
    return { status: "ambiguous", candidates: input.candidates };
  }
  return {
    status: "resolved",
    selection: {
      ...selected,
      selectionRule: "oncology_primary_diagnosis_admin_v3",
      resolverModel: input.model,
      resolverPromptVersion: input.promptVersion,
      resolverConfidence: input.decision.confidence,
      resolvedByAdminUserId: input.adminUserId,
      resolvedAt: input.resolvedAt,
    },
  };
}

function primaryConditionEvidenceScore(label: string): number {
  const primarySignals = label.match(ONCOLOGY_PRIMARY_TERMS)?.length ?? 0;
  const nonPrimarySignals =
    label.match(NON_PRIMARY_CONDITION_TERMS)?.length ?? 0;
  return primarySignals * 4 - nonPrimarySignals * 12;
}

const GENERIC_CONDITION_TOKENS = new Set([
  "adult",
  "advanced",
  "cancer",
  "carcinoma",
  "malignant",
  "malignancy",
  "metastatic",
  "neoplasm",
  "oncology",
  "other",
  "patient",
  "primary",
  "solid",
  "stage",
  "tumor",
  "tumour",
  "unknown",
  "unspecified",
]);

function conditionTokens(label: string): Set<string> {
  return new Set(
    normalizeTerminologySegment(label)
      .split(" ")
      .filter(
        (token) => token.length >= 3 && !GENERIC_CONDITION_TOKENS.has(token),
      ),
  );
}

export function isBroadOncologyProfileCondition(label: string): boolean {
  const normalized = normalizeTerminologySegment(label);
  if (!ONCOLOGY_PRIMARY_TERMS.test(normalized)) return false;
  ONCOLOGY_PRIMARY_TERMS.lastIndex = 0;
  return (
    conditionTokens(normalized).size <= 1 &&
    /\b(cancer|malignant|malignancy|neoplasm|oncology|tumou?r)\b/iu.test(
      normalized,
    )
  );
}

function isCompatibleWithProfile(profile: string, candidate: string): boolean {
  const profileTokens = conditionTokens(profile);
  if (profileTokens.size === 0) return true;
  const candidateTokens = conditionTokens(candidate);
  return [...profileTokens].every((token) => candidateTokens.has(token));
}

function evidenceSpecificity(label: string): number {
  return (
    conditionTokens(label).size * 10 + primaryConditionEvidenceScore(label)
  );
}

function normalizeTerminologySegment(value: string): string {
  return value
    .normalize("NFKC")
    .toLocaleLowerCase("en-US")
    .replace(/[^\p{Letter}\p{Number}]+/gu, " ")
    .trim()
    .replace(/\s+/gu, " ");
}

function terminologyVariants(label: string): string[] {
  return Array.from(
    new Set(
      label
        .split(/[()[\]{}/|;,，]+/u)
        .map(normalizeTerminologySegment)
        .filter(Boolean),
    ),
  );
}

function isSignificantTerminologyVariant(value: string): boolean {
  const compactLength = value.replaceAll(" ", "").length;
  const wordCount = value.split(" ").filter(Boolean).length;
  const containsNonAscii = Array.from(value).some(
    (character) => (character.codePointAt(0) ?? 0) > 127,
  );
  return (
    (containsNonAscii && compactLength >= 4) ||
    (wordCount >= 2 && compactLength >= 8) ||
    compactLength >= 12
  );
}

function labelsDescribeSameCondition(a: string, b: string): boolean {
  const aVariants = terminologyVariants(a);
  const bVariants = new Set(terminologyVariants(b));
  return aVariants.some(
    (variant) =>
      isSignificantTerminologyVariant(variant) && bVariants.has(variant),
  );
}

function collapseEquivalentEvidence(
  evidence: PrimaryConditionEvidence[],
): PrimaryConditionEvidence[] {
  const groups: PrimaryConditionEvidence[][] = [];
  for (const candidate of evidence) {
    const group = groups.find((entries) =>
      entries.some((entry) =>
        labelsDescribeSameCondition(entry.label, candidate.label),
      ),
    );
    if (group) {
      group.push(candidate);
    } else {
      groups.push([candidate]);
    }
  }

  return groups.flatMap((entries) => {
    const representative = entries.reduce((selected, candidate) =>
      candidate.label.length > selected.label.length ? candidate : selected,
    );
    return representative ? [representative] : [];
  });
}

export function resolvePrimaryConditionEvidence(input: {
  profileCondition: string | null;
  evidence: PrimaryConditionEvidence[];
}): PrimaryConditionResolution {
  const profileCondition = input.profileCondition?.trim();
  if (profileCondition) {
    if (isBroadOncologyProfileCondition(profileCondition)) {
      const compatible = collapseEquivalentEvidence(input.evidence)
        .filter((candidate) =>
          isCompatibleWithProfile(profileCondition, candidate.label),
        )
        .map((candidate) => ({
          candidate,
          score: evidenceSpecificity(candidate.label),
        }))
        .filter(({ score }) => score > evidenceSpecificity(profileCondition))
        .sort((left, right) => right.score - left.score);
      const best = compatible[0];
      const next = compatible[1];
      if (best && (!next || best.score > next.score)) {
        return {
          status: "resolved",
          selection: {
            ...best.candidate,
            selectionRule: "broad_profile_oncology_evidence_v3",
          },
        };
      }
      if (best && next && best.score === next.score) {
        return {
          status: "ambiguous",
          candidates: compatible
            .filter(({ score }) => score === best.score)
            .map(({ candidate }) => candidate),
        };
      }
    }
    return {
      status: "resolved",
      selection: {
        label: profileCondition,
        selectionRule: "explicit_profile",
      },
    };
  }

  let selectedScore = Number.NEGATIVE_INFINITY;
  let topCandidates: PrimaryConditionEvidence[] = [];
  for (const candidate of collapseEquivalentEvidence(input.evidence)) {
    const score = primaryConditionEvidenceScore(candidate.label);
    if (score > selectedScore) {
      selectedScore = score;
      topCandidates = [candidate];
    } else if (score === selectedScore) {
      topCandidates.push(candidate);
    }
  }

  if (selectedScore <= 0 || topCandidates.length === 0) {
    return { status: "missing" };
  }

  if (topCandidates.length > 1) {
    return {
      status: "ambiguous",
      candidates: topCandidates,
    };
  }

  const selected = topCandidates[0];
  if (!selected) {
    return { status: "missing" };
  }
  return {
    status: "resolved",
    selection: {
      ...selected,
      selectionRule: "oncology_primary_diagnosis_v1",
    },
  };
}
