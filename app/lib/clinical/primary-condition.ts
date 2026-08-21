import { z } from "zod";

export const PRIMARY_CONDITION_TIE_BREAK_PROMPT_VERSION = 1;

const ONCOLOGY_PRIMARY_TERMS =
  /\b(cancer|carcinoma|adenocarcinoma|sarcoma|lymphoma|leukemia|melanoma|myeloma|malignant|neoplasm|tumou?r)\b|(?:癌|肿瘤|腫瘤|白血病|淋巴瘤|黑色素瘤|骨髓瘤)/giu;
const NON_PRIMARY_CONDITION_TERMS =
  /\b(secondary|metastatic|metastases|metastasis|history of|family history|screening|rule out|suspected|therapy|treatment)\b/giu;

export type PrimaryConditionEvidence = {
  label: string;
  documentId: string;
  sourceJobId: string;
};

export const primaryConditionTieRequestSchema = z.object({
  candidates: z
    .array(
      z.object({
        label: z.string().trim().min(1).max(500),
      }),
    )
    .min(2)
    .max(30),
  patientSummary: z.string().trim().min(1).max(24_000),
  language: z.string().trim().min(2).max(35),
});

export const primaryConditionTieResponseSchema = z.object({
  selectedIndex: z.number().int().nonnegative().nullable(),
  model: z.string().trim().min(1).max(200),
  promptVersion: z.literal(PRIMARY_CONDITION_TIE_BREAK_PROMPT_VERSION),
});

export type PrimaryConditionTieRequest = z.infer<
  typeof primaryConditionTieRequestSchema
>;
export type PrimaryConditionTieResolution = z.infer<
  typeof primaryConditionTieResponseSchema
>;

export type PrimaryConditionTieResolver = (input: {
  candidates: PrimaryConditionEvidence[];
  patientSummary: string;
  language: string;
}) => Promise<PrimaryConditionTieResolution | null>;

export type PrimaryConditionSelection =
  | {
      label: string;
      selectionRule: "explicit_profile";
    }
  | (PrimaryConditionEvidence & {
      selectionRule: "oncology_primary_diagnosis_v1";
    })
  | (PrimaryConditionEvidence & {
      selectionRule: "oncology_primary_diagnosis_ai_tie_break_v1";
      resolverModel: string;
      resolverPromptVersion: number;
    });

function primaryConditionEvidenceScore(label: string): number {
  const primarySignals = label.match(ONCOLOGY_PRIMARY_TERMS)?.length ?? 0;
  const nonPrimarySignals =
    label.match(NON_PRIMARY_CONDITION_TERMS)?.length ?? 0;
  return primarySignals * 4 - nonPrimarySignals * 12;
}

export async function resolvePrimaryConditionEvidence(input: {
  profileCondition: string | null;
  evidence: PrimaryConditionEvidence[];
  patientSummary: string;
  language: string;
  resolveTie?: PrimaryConditionTieResolver;
}): Promise<PrimaryConditionSelection | null> {
  const profileCondition = input.profileCondition?.trim();
  if (profileCondition) {
    return {
      label: profileCondition,
      selectionRule: "explicit_profile",
    };
  }

  let selectedScore = Number.NEGATIVE_INFINITY;
  let topCandidates: PrimaryConditionEvidence[] = [];
  for (const candidate of input.evidence) {
    const score = primaryConditionEvidenceScore(candidate.label);
    if (score > selectedScore) {
      selectedScore = score;
      topCandidates = [candidate];
    } else if (score === selectedScore) {
      topCandidates.push(candidate);
    }
  }

  if (selectedScore <= 0 || topCandidates.length === 0) {
    return null;
  }

  if (topCandidates.length === 1) {
    const selected = topCandidates[0];
    if (!selected) return null;
    return {
      ...selected,
      selectionRule: "oncology_primary_diagnosis_v1",
    };
  }

  if (!input.resolveTie) {
    return null;
  }

  const rawResolution = await input.resolveTie({
    candidates: topCandidates,
    patientSummary: input.patientSummary,
    language: input.language,
  });
  const resolution = primaryConditionTieResponseSchema.safeParse(rawResolution);
  if (!resolution.success || resolution.data.selectedIndex === null) {
    return null;
  }

  const selected = topCandidates[resolution.data.selectedIndex];
  if (!selected) {
    return null;
  }

  return {
    ...selected,
    selectionRule: "oncology_primary_diagnosis_ai_tie_break_v1",
    resolverModel: resolution.data.model,
    resolverPromptVersion: resolution.data.promptVersion,
  };
}
