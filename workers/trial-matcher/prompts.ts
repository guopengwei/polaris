import { getLanguageName } from "~/lib/i18n/language-names";
import type { PreparedTrialAssessment, TrialSearchTerms } from "./types";

export function buildSearchTermsPrompt(input: {
  safeContext: string;
  guidelineSeed?: string | null;
  language?: string;
}): string {
  const languageNote =
    input.language && input.language !== "en"
      ? `Note: The patient summary may be in ${getLanguageName(input.language)}, but extract all medical terms in English.\n\n`
      : "";

  return `${languageNote}Extract clinical trial search terms from this patient's medical summary.

Rules:
- Prefer precise biomarkers and gene variants when present (e.g. "BRAF V600E", "KRAS G12C", "EGFR exon 19 deletion", "ALK fusion").
- If you find a specific variant, include both the gene symbol (e.g. "BRAF") and the variant token (e.g. "V600E") in mutationKeywords when possible.
- Avoid generic, low-signal terms like "mutation", "positive", "abnormal", or drug names unless they are central eligibility markers.
- DISTINGUISH SUBTYPES: If the patient has a specific cancer subtype (e.g., "Extrahepatic Cholangiocarcinoma" vs "Intrahepatic"), extract it in "cancerSubtype".
- EXCLUSION TERMS: Identify terms that would make a trial irrelevant. For example, if patient has "Extrahepatic", "Intrahepatic" is a negative keyword. If patient has "High Bilirubin", "Normal Organ Function" might be a conflict, but focus on clear keyword mismatches like wrong subtype.

Patient Summary:
${input.safeContext}
${formatGuidelineSeedBlock(input.guidelineSeed)}

Return ONLY a JSON object with:
{
  "condition": "primary cancer type or condition",
  "conditionKeywords": ["synonyms", "medical variations", "MeSH terms"],
  "biomarkers": ["biomarker1", "biomarker2"],
  "location": "city or state for proximity",
  "keywords": ["additional disease keywords", "specific symptoms", "comorbidities"],
  "mutationKeywords": ["KRAS", "EGFR", "BRAF", "V600E", "gene variants"],
  "cancerSubtype": "specific subtype (e.g. Intrahepatic vs Extrahepatic) or null",
  "negativeKeywords": ["terms that should NOT be in the trial title", "Intrahepatic", "Hepatocellular"],
  "staging": "TNM or stage (e.g., Stage III)",
  "treatmentStatus": "e.g. 'treatment naive', 'refractory', 'progression on first-line', 'second-line'",
  "demographics": {
    "sex": "male" | "female" | "other" | null,
    "minAge": number | null,
    "maxAge": number | null
  }
}`;
}

export function buildEligibilityPrompt(input: {
  safeContext: string;
  safeCriteria: string;
  trialTitle: string;
  nctId: string;
  searchSignals: TrialSearchTerms;
  guidelineSeed?: string | null;
  language?: string;
}): string {
  const languageInstruction =
    input.language && input.language !== "en"
      ? `LANGUAGE: Provide the rationale in ${getLanguageName(input.language)}. Keep medical terminology and trial criteria in English for clinical accuracy.\n\n`
      : "";

  return `${languageInstruction}You are an expert clinical research associate assessing patient eligibility for a clinical trial.
Perform a rigorous step-by-step analysis comparing the Patient Summary against the Eligibility Criteria.

Patient Summary:
${input.safeContext}
${formatGuidelineSeedBlock(input.guidelineSeed)}

Trial: ${input.trialTitle}
NCT ID: ${input.nctId}
Eligibility Criteria:
${input.safeCriteria}

Patient Matching Signals:
${formatSearchSignals(input.searchSignals)}

Task:
1. Analyze Inclusion Criteria: Check if the patient meets each key inclusion criterion.
2. Analyze Exclusion Criteria: Check if the patient triggers any exclusion criterion.
3. Determine Eligibility:
   - "Likely Eligible": Meets main inclusion criteria AND no exclusions found.
   - "Potential Fit": Meets condition but some criteria are unclear/missing in patient summary.
   - "More Information Needed": Critical criteria (like biomarkers or prior lines of therapy) are missing.
   - "Likely Ineligible": Clearly fails an inclusion criterion OR meets an exclusion criterion.
4. Calculate Relevance Score (0-100):
   - 90-100: Perfect fit (Exact condition, exact biomarker, correct line of therapy).
   - 70-89: Good fit (Matches condition & main criteria, minor unknowns).
   - 50-69: Potential fit (Matches condition, but some criteria are ambiguous).
   - <50: Poor fit or Ineligible.

Return ONLY a JSON object:
{
  "decision": "Likely Eligible" | "Potential Fit" | "More Information Needed" | "Likely Ineligible",
  "rationale": "Concise reasoning based on inclusion/exclusion analysis",
  "matched_criteria": ["criterion1", "criterion2"],
  "missing_information": ["specific info needed to confirm eligibility"],
  "relevance_score": 0-100
}`;
}

export function buildAssessmentBatchPrompt(input: {
  languageInstruction: string;
  safeContext: string;
  searchSignalText: string;
  trials: PreparedTrialAssessment[];
  guidelineSeed?: string | null;
}): { prompt: string; trialsSection: string } {
  const trialsSection = input.trials
    .map((trial) =>
      [
        `Trial Key: ${trial.trialKey}`,
        `Trial: ${trial.trialTitle}`,
        `NCT ID: ${trial.nctId}`,
        "Eligibility Criteria:",
        trial.safeCriteria,
      ].join("\n"),
    )
    .join("\n\n");

  const prompt =
    `${input.languageInstruction}You are an expert clinical research associate assessing patient eligibility for multiple clinical trials.\n` +
    "Compare the patient summary against each trial and reason carefully about inclusion and exclusion criteria.\n\n" +
    `Patient Summary:\n${input.safeContext}\n${formatGuidelineSeedBlock(input.guidelineSeed)}\nPatient Matching Signals:\n${input.searchSignalText}\n\nTrials:\n${trialsSection}\n\n` +
    "Return ONLY a JSON array. Each entry must include trialKey, nctId, decision, rationale, matched_criteria, missing_information, and relevance_score (0-100).";

  return { prompt, trialsSection };
}

function formatGuidelineSeedBlock(guidelineSeed?: string | null): string {
  const trimmed = guidelineSeed?.trim();
  return trimmed ? `\nPrior Guideline Analysis:\n${trimmed}\n` : "";
}

export function buildBatchLanguageInstruction(language?: string): string {
  return language && language !== "en"
    ? `LANGUAGE: Provide the rationale in ${getLanguageName(language)}. Keep medical terminology and trial criteria in English for clinical accuracy.

`
    : "";
}

export function formatSearchSignals(searchSignals: TrialSearchTerms): string {
  const biomarkerText =
    searchSignals.biomarkers.length > 0
      ? searchSignals.biomarkers.join(", ")
      : "None specified";

  const mutationText =
    searchSignals.mutationKeywords.length > 0
      ? searchSignals.mutationKeywords.join(", ")
      : "None specified";

  const keywordsText =
    searchSignals.keywords.length > 0
      ? searchSignals.keywords.join(", ")
      : "None specified";

  const negativeKeywordsText =
    searchSignals.negativeKeywords.length > 0
      ? searchSignals.negativeKeywords.join(", ")
      : "None specified";

  const stagingText = searchSignals.staging || "Not specified";
  const treatmentStatusText = searchSignals.treatmentStatus || "Not specified";

  const demographicsParts: string[] = [];
  if (searchSignals.demographics.sex) {
    demographicsParts.push(
      `Sex: ${searchSignals.demographics.sex.toUpperCase()}`,
    );
  }
  const { minAge, maxAge } = searchSignals.demographics;
  if (minAge !== undefined || maxAge !== undefined) {
    if (minAge !== undefined && maxAge !== undefined && maxAge !== minAge) {
      demographicsParts.push(`Age: ${minAge}-${maxAge}`);
    } else if (minAge !== undefined) {
      demographicsParts.push(`Age: ${minAge}+`);
    } else if (maxAge !== undefined) {
      demographicsParts.push(`Age: ≤${maxAge}`);
    }
  }
  const demographicsText =
    demographicsParts.length > 0
      ? demographicsParts.join(", ")
      : "Not specified";

  return [
    `Condition focus: ${searchSignals.condition}`,
    `Subtype focus: ${searchSignals.cancerSubtype || "None specified"}`,
    `Biomarkers of interest: ${biomarkerText}`,
    `Mutation keywords: ${mutationText}`,
    `Additional keywords: ${keywordsText}`,
    `Negative keywords: ${negativeKeywordsText}`,
    `Staging: ${stagingText}`,
    `Treatment status: ${treatmentStatusText}`,
    `Location preference: ${searchSignals.location}`,
    `Patient demographics: ${demographicsText}`,
  ].join("\n");
}
