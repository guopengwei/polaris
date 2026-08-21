const ONCOLOGY_PRIMARY_TERMS =
  /\b(cancer|carcinoma|adenocarcinoma|sarcoma|lymphoma|leukemia|melanoma|myeloma|malignant|neoplasm|tumou?r)\b|(?:癌|肿瘤|腫瘤|白血病|淋巴瘤|黑色素瘤|骨髓瘤)/giu;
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
    });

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

function primaryConditionEvidenceScore(label: string): number {
  const primarySignals = label.match(ONCOLOGY_PRIMARY_TERMS)?.length ?? 0;
  const nonPrimarySignals =
    label.match(NON_PRIMARY_CONDITION_TERMS)?.length ?? 0;
  return primarySignals * 4 - nonPrimarySignals * 12;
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
