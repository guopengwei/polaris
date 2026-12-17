import { trialRecruitment } from "~/lib/trial-recruitment";
import {
  BASKET_TRIAL_DISEASE_MATCH_FACTOR,
  BASKET_TRIAL_TERMS,
  BROAD_CONDITION_TERMS,
  COUNTRY_ALIAS_TO_CANONICAL,
  INTERVENTIONAL_STUDY_TYPE,
  LOCATION_TIER_SCORE,
  MIN_POSITIVE_FIT_SCORE,
  NO_LOCATION_PREFERENCE_TOKENS,
  STATUS_SCORE_MAP,
  SUBTYPE_MISSING_MATCH_FACTOR,
  THERAPY_THEMES,
  TREATMENT_PRIMARY_PURPOSE,
  WEIGHTS,
} from "./constants";
import type {
  ClinicalTrial,
  LocationMatchTier,
  ParsedLocation,
  PreAssessmentOutcome,
  TrialInclusionOutcome,
  TrialSearchTerms,
} from "./types";

export function containsClinicalTerm(text: string, term: string): boolean {
  const normalizedTerm = normalizeTextForOverlap(term).trim();
  if (!normalizedTerm) return false;
  const normalizedText = ` ${normalizeTextForOverlap(text).trim()} `;
  return normalizedText.includes(` ${normalizedTerm} `);
}

export function scoreTrial(
  trial: ClinicalTrial,
  searchTerms: TrialSearchTerms,
  options?: {
    conditionMatchers?: string[];
    highSpecificityTerms?: string[];
  },
): {
  fitScore: number;
  matchSignals: string[];
  warningSignals: string[];
  diseaseMatchFactor: number;
} {
  let score = 0;
  const matches = new Set<string>();
  const warnings = new Set<string>();

  const title = trial.title.toLowerCase();
  const criteria = trial.eligibility_criteria.toLowerCase();
  const combinedText = `${title}\n${criteria}`;

  const conditionMatchers =
    options?.conditionMatchers ?? buildConditionMatchers(searchTerms);
  const highSpecificityTerms =
    options?.highSpecificityTerms ?? buildHighSpecificityTerms(searchTerms);
  const diseaseMatchFactor = computeDiseaseMatchFactor(
    trial,
    searchTerms,
    conditionMatchers,
    highSpecificityTerms,
  );

  const variantTokenPattern = /\b([A-Z][0-9]{1,4}[A-Z])\b/gu;
  const patientVariantTokens = new Set<string>();
  for (const term of [
    ...(searchTerms.biomarkers ?? []),
    ...(searchTerms.mutationKeywords ?? []),
  ]) {
    const normalizedTerm = term.toUpperCase().replace(/[^A-Z0-9]+/g, " ");
    for (const match of normalizedTerm.matchAll(variantTokenPattern)) {
      const token = match[1];
      if (token) {
        patientVariantTokens.add(token);
      }
    }
  }

  for (const theme of THERAPY_THEMES) {
    if (theme.terms.some((term) => combinedText.includes(term.toLowerCase()))) {
      score += WEIGHTS.targetedTherapyContext;
      matches.add(`${theme.label} signals present`);
    }
  }

  if (trialMatchesCondition(trial, conditionMatchers)) {
    score += WEIGHTS.condition;
    matches.add(`Matches cancer type: ${searchTerms.condition}`);
  }

  if (searchTerms.cancerSubtype) {
    if (trialMatchesSubtype(trial, searchTerms.cancerSubtype)) {
      score += WEIGHTS.subtype;
      matches.add(`Matches cancer subtype: ${searchTerms.cancerSubtype}`);
    }
  }

  if (searchTerms.negativeKeywords) {
    for (const neg of searchTerms.negativeKeywords) {
      if (containsClinicalTerm(combinedText, neg)) {
        score -= 50;
        warnings.add(`Possible exclusion: ${neg}`);
      }
    }
  }

  for (const biomarker of searchTerms.biomarkers) {
    if (containsClinicalTerm(combinedText, biomarker)) {
      score += WEIGHTS.biomarker;
      matches.add(`Biomarker: ${biomarker}`);
    }
  }

  for (const mutation of searchTerms.mutationKeywords) {
    if (containsClinicalTerm(combinedText, mutation)) {
      score += WEIGHTS.mutation;
      matches.add(`Mutation: ${mutation}`);
    }
  }

  for (const variantToken of patientVariantTokens) {
    if (!variantToken) continue;
    if (containsClinicalTerm(combinedText, variantToken)) {
      score += WEIGHTS.exactVariantBonus;
      matches.add(`Variant: ${variantToken}`);
    }
  }

  if (searchTerms.staging) {
    const normalizedStage = searchTerms.staging.toLowerCase();
    if (combinedText.includes(normalizedStage)) {
      score += WEIGHTS.related;
      matches.add(`Stage mentions ${searchTerms.staging}`);
    }
  }

  for (const keyword of searchTerms.keywords) {
    if (title.includes(keyword.toLowerCase())) {
      score += WEIGHTS.related;
    }
  }

  const statusScore =
    STATUS_SCORE_MAP.get(trial.statusKey || "unknown") ??
    STATUS_SCORE_MAP.get("unknown");
  if (typeof statusScore === "number") {
    score += WEIGHTS.status + statusScore / 5;
    if (isRecruitingStatus(trial.statusKey)) {
      matches.add(`Status: ${trial.status}`);
    }
  }

  const hasLocationPreference = hasPreferredLocation(searchTerms.location);
  const locationMatchTier = resolveLocationMatchTier(
    searchTerms.location,
    openSiteLocations(trial),
  );

  if (locationMatchTier !== "none") {
    score += LOCATION_TIER_SCORE[locationMatchTier];
    matches.add(
      locationMatchTier === "city"
        ? `Location closely matches ${searchTerms.location}`
        : locationMatchTier === "region"
          ? `Location matches ${searchTerms.location}`
          : `Country matches ${searchTerms.location}`,
    );
  } else if (hasLocationPreference) {
    warnings.add(`Location preference: ${searchTerms.location}`);
  }

  const patientSex = searchTerms.demographics.sex;
  if (
    patientSex &&
    trial.sex &&
    trial.sex !== "all" &&
    trial.sex !== patientSex
  ) {
    warnings.add(`Requires ${trial.sex} participants`);
  }

  const patientMinAge = searchTerms.demographics.minAge;
  const patientMaxAge = searchTerms.demographics.maxAge;
  if (
    typeof patientMinAge === "number" &&
    typeof trial.maxAge === "number" &&
    patientMinAge > trial.maxAge
  ) {
    warnings.add(`Exceeds trial maximum age ${trial.maxAge}`);
  }
  if (
    typeof patientMaxAge === "number" &&
    typeof trial.minAge === "number" &&
    patientMaxAge < trial.minAge
  ) {
    warnings.add(`Below trial minimum age ${trial.minAge}`);
  }

  if (trial.originTag) {
    matches.add(`Search origin: ${trial.originTag}`);
  }

  if (score < MIN_POSITIVE_FIT_SCORE) {
    warnings.add("Limited signal overlap with patient summary");
  }

  return {
    fitScore: Math.max(score, 0),
    matchSignals: Array.from(matches),
    warningSignals: Array.from(warnings),
    diseaseMatchFactor,
  };
}

export function evaluatePreAssessment(
  trial: ClinicalTrial,
  searchTerms: TrialSearchTerms,
  strictLocation: boolean,
): PreAssessmentOutcome {
  const reasons: string[] = [];

  if (
    !trial.eligibility_criteria?.trim() ||
    trial.eligibility_criteria === "No eligibility criteria provided."
  ) {
    reasons.push("Registry eligibility criteria unavailable");
  }

  if (!isRecruitingStatus(trial.statusKey)) {
    reasons.push(
      `Status ${trial.status || "Unknown"} does not confirm open recruitment`,
    );
  }

  const patientSex = searchTerms.demographics.sex;
  if (
    patientSex &&
    trial.sex &&
    trial.sex !== "all" &&
    trial.sex !== patientSex
  ) {
    reasons.push(`Requires ${trial.sex} participants`);
  }

  const patientMinAge = searchTerms.demographics.minAge;
  const patientMaxAge = searchTerms.demographics.maxAge;

  if (
    typeof patientMinAge === "number" &&
    typeof trial.maxAge === "number" &&
    patientMinAge > trial.maxAge
  ) {
    reasons.push(`Trial maximum age ${trial.maxAge}`);
  }

  if (
    typeof patientMaxAge === "number" &&
    typeof trial.minAge === "number" &&
    patientMaxAge < trial.minAge
  ) {
    reasons.push(`Trial minimum age ${trial.minAge}`);
  }

  const preferredLocation = searchTerms.location?.trim();
  const hasLocationPreference = hasPreferredLocation(preferredLocation);
  const locationMatchTier = resolveLocationMatchTier(
    preferredLocation,
    openSiteLocations(trial),
  );

  if (strictLocation && hasLocationPreference && locationMatchTier === "none") {
    reasons.push(`Location preference: ${preferredLocation}`);
  } else if (strictLocation && !hasLocationPreference) {
    // No-op by design: strict location only applies when users set a
    // specific location preference.
  }

  return {
    allowAssessment: reasons.length === 0,
    reasons,
  };
}

export function incrementDeferredReasonCounts(
  counts: Map<string, number>,
  reasons: string[],
): void {
  for (const reason of reasons) {
    const key = reason || "unspecified";
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }
}

function normalizeCtgovKey(value: string | null | undefined): string | null {
  if (!value || typeof value !== "string") {
    return null;
  }
  const normalized = value
    .replace(/[_-]+/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .toUpperCase()
    .replace(/\s+/g, "_");
  return normalized.length > 0 ? normalized : null;
}

export function isBroadConditionTerm(value: string): boolean {
  const normalized = value
    .replace(/[_-]+/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();
  if (!normalized) {
    return true;
  }
  if (BROAD_CONDITION_TERMS.has(normalized)) {
    return true;
  }
  return (
    normalized.includes("solid tumor") ||
    normalized.includes("solid tumour") ||
    normalized === "cancer" ||
    normalized === "tumor" ||
    normalized === "tumour" ||
    normalized === "carcinoma" ||
    normalized === "neoplasm" ||
    normalized === "malignancy"
  );
}

export function buildConditionMatchers(
  searchTerms: TrialSearchTerms,
): string[] {
  const matchers = new Set<string>();
  const candidates = [
    searchTerms.condition,
    ...(searchTerms.conditionKeywords ?? []),
    searchTerms.cancerSubtype,
  ].filter((term): term is string => typeof term === "string");

  for (const candidate of candidates) {
    const normalized = candidate.trim().toLowerCase();
    if (!normalized) continue;
    matchers.add(normalized);
  }

  const conditionLower = searchTerms.condition.toLowerCase();
  const looksLikeCholangio =
    conditionLower.includes("cholangiocarcinoma") ||
    conditionLower.includes("bile duct") ||
    conditionLower.includes("biliary");

  if (looksLikeCholangio) {
    for (const synonym of [
      "cholangiocarcinoma",
      "bile duct cancer",
      "biliary tract cancer",
      "biliary tract carcinoma",
      "bile duct carcinoma",
      "intrahepatic cholangiocarcinoma",
      "extrahepatic cholangiocarcinoma",
    ]) {
      matchers.add(synonym);
    }
  }

  return Array.from(matchers).filter(
    (matcher) => !isBroadConditionTerm(matcher),
  );
}

function trialMatchesCondition(
  trial: ClinicalTrial,
  matchers: string[],
): boolean {
  if (matchers.length === 0) {
    return false;
  }

  const conditionsText = (trial.conditions ?? []).join(" | ").toLowerCase();
  const titleText = trial.title.toLowerCase();
  const criteriaText = trial.eligibility_criteria.toLowerCase();
  const combined = `${titleText}\n${conditionsText}\n${criteriaText}`;

  for (const matcher of matchers) {
    if (matcher && combined.includes(matcher)) {
      return true;
    }
  }

  return false;
}

function trialMatchesSubtype(trial: ClinicalTrial, subtype: string): boolean {
  const normalizedSubtype = subtype.trim().toLowerCase();
  if (!normalizedSubtype) {
    return false;
  }

  const conditionsText = (trial.conditions ?? []).join(" | ").toLowerCase();
  const combined =
    `${trial.title}\n${conditionsText}\n${trial.eligibility_criteria}`.toLowerCase();
  return combined.includes(normalizedSubtype);
}

function computeDiseaseMatchFactor(
  trial: ClinicalTrial,
  searchTerms: TrialSearchTerms,
  conditionMatchers: string[],
  highSpecificityTerms: string[],
): number {
  const matchersAvailable = conditionMatchers.length > 0;
  const matchesCondition = matchersAvailable
    ? trialMatchesCondition(trial, conditionMatchers)
    : false;

  const subtype = searchTerms.cancerSubtype?.trim();
  const matchesSubtype = subtype ? trialMatchesSubtype(trial, subtype) : false;
  const isBasket = isBasketTrial(trial);
  const hasBiomarkerOverlap = matchesBiomarker(trial, highSpecificityTerms);

  if (matchesCondition) {
    if (subtype) {
      return matchesSubtype ? 1 : SUBTYPE_MISSING_MATCH_FACTOR;
    }
    return 1;
  }

  if (!matchersAvailable) {
    return 1;
  }

  if (isBasket) {
    if (hasBiomarkerOverlap) {
      return BASKET_TRIAL_DISEASE_MATCH_FACTOR;
    }
    // Allow broad basket trials to surface even with weak/no biomarker
    // overlap, but downweight them to avoid outranking disease-specific fits.
    return BASKET_TRIAL_DISEASE_MATCH_FACTOR * 0.5;
  }

  return 0;
}

function isBasketTrial(trial: ClinicalTrial): boolean {
  const conditionsText = (trial.conditions ?? []).join(" | ").toLowerCase();
  const combined =
    `${trial.title}\n${conditionsText}\n${trial.eligibility_criteria}`.toLowerCase();
  return BASKET_TRIAL_TERMS.some((term) => combined.includes(term));
}

export function buildHighSpecificityTerms(
  searchTerms: TrialSearchTerms,
): string[] {
  return Array.from(
    new Set(
      [...searchTerms.biomarkers, ...searchTerms.mutationKeywords]
        .map((term) => term.trim())
        .filter(Boolean),
    ),
  );
}

function normalizeTextForOverlap(text: string): string {
  return text.toLowerCase().replace(/[^a-z0-9]+/g, " ");
}

function computeBiomarkerOverlapCount(
  trial: ClinicalTrial,
  highSpecificityTerms: string[],
): number {
  if (highSpecificityTerms.length === 0) {
    return 0;
  }

  const combined = normalizeTextForOverlap(
    `${trial.title}\n${trial.eligibility_criteria}`,
  );

  let overlap = 0;

  for (const term of highSpecificityTerms) {
    const normalizedTerm = normalizeTextForOverlap(term).trim();
    if (normalizedTerm.length < 3) {
      continue;
    }
    if (containsClinicalTerm(combined, normalizedTerm)) {
      overlap += 1;
    }
  }

  return overlap;
}

function matchesBiomarker(
  trial: ClinicalTrial,
  highSpecificityTerms: string[],
): boolean {
  return computeBiomarkerOverlapCount(trial, highSpecificityTerms) > 0;
}

export function evaluateTrialInclusion(
  trial: ClinicalTrial,
  conditionMatchers: string[],
  _highSpecificityTerms: string[],
): TrialInclusionOutcome {
  const reasons: string[] = [];

  const studyTypeKey = normalizeCtgovKey(trial.studyType);
  if (studyTypeKey && studyTypeKey !== INTERVENTIONAL_STUDY_TYPE) {
    reasons.push(`Study type ${studyTypeKey}`);
  }

  const primaryPurposeKey = normalizeCtgovKey(trial.primaryPurpose);
  if (primaryPurposeKey && primaryPurposeKey !== TREATMENT_PRIMARY_PURPOSE) {
    reasons.push(`Primary purpose ${primaryPurposeKey}`);
  }

  const matchersAvailable = conditionMatchers.length > 0;
  const matchesCondition = matchersAvailable
    ? trialMatchesCondition(trial, conditionMatchers)
    : false;
  const isBasket = isBasketTrial(trial);

  if (!matchesCondition && !isBasket) {
    if (matchersAvailable) {
      reasons.push("Condition mismatch");
    }
  }

  return {
    include: reasons.length === 0,
    reasons,
  };
}

function openSiteLocations(trial: ClinicalTrial): string {
  // Old in-flight checkpoints may lack sites. A summary cannot prove that
  // any particular site is currently accepting enrollment.
  return (trial.sites ?? [])
    .filter((site) => trialRecruitment(site.status) === "open")
    .map((site) =>
      [site.city, site.region, site.country].filter(Boolean).join(", "),
    )
    .join("; ");
}

function hasPreferredLocation(location: string | null | undefined): boolean {
  if (typeof location !== "string") {
    return false;
  }
  const normalized = normalizeLocationText(location);
  if (!normalized) {
    return false;
  }
  return !NO_LOCATION_PREFERENCE_TOKENS.has(normalized);
}

function resolveLocationMatchTier(
  preferredLocation: string | null | undefined,
  trialLocation: string | null | undefined,
): LocationMatchTier {
  const preferred = parseLocation(preferredLocation ?? "", "preferred");
  if (!preferred.hasPreference) {
    return "none";
  }

  let bestTier: LocationMatchTier = "none";
  for (const candidate of splitTrialLocationCandidates(trialLocation ?? "")) {
    const trial = parseLocation(candidate, "trial");
    const tier = resolveParsedLocationMatchTier(preferred, trial);
    if (tier === "city") {
      return "city";
    }
    if (tier === "region") {
      bestTier = "region";
    } else if (tier === "country" && bestTier === "none") {
      bestTier = "country";
    }
  }

  return bestTier;
}

function resolveParsedLocationMatchTier(
  preferred: ParsedLocation,
  trial: ParsedLocation,
): LocationMatchTier {
  if (!trial.normalized || trial.normalized === "not specified") {
    return "none";
  }

  if (
    preferred.normalized &&
    (trial.normalized.includes(preferred.normalized) ||
      preferred.normalized.includes(trial.normalized))
  ) {
    if (preferred.nonCountryParts.size >= 2) {
      return "city";
    }
    if (preferred.nonCountryParts.size === 1) {
      return "region";
    }
    return "country";
  }

  const nonCountryMatches = countSetIntersection(
    preferred.nonCountryParts,
    trial.nonCountryParts,
  );
  if (nonCountryMatches >= 2) {
    return "city";
  }
  if (nonCountryMatches === 1) {
    return "region";
  }

  const countryMatches = countSetIntersection(
    preferred.countryParts,
    trial.countryParts,
  );
  if (
    countryMatches > 0 &&
    (preferred.nonCountryParts.size === 0 || preferred.parts.length === 1)
  ) {
    return "country";
  }

  return "none";
}

function splitTrialLocationCandidates(value: string): string[] {
  const trimmed = value.trim();
  if (!trimmed) {
    return [trimmed];
  }
  const candidates = trimmed
    .split(";")
    .map((part) => part.trim())
    .filter((part) => part && !/^\+\d+\s+more$/i.test(part));
  return candidates.length > 0 ? candidates : [trimmed];
}

function parseLocation(
  value: string,
  role: "preferred" | "trial",
): ParsedLocation {
  const normalized = normalizeLocationText(value);
  if (!normalized) {
    return {
      normalized: "",
      parts: [],
      countryParts: new Set<string>(),
      nonCountryParts: new Set<string>(),
      hasPreference: false,
    };
  }

  if (role === "preferred" && NO_LOCATION_PREFERENCE_TOKENS.has(normalized)) {
    return {
      normalized,
      parts: [],
      countryParts: new Set<string>(),
      nonCountryParts: new Set<string>(),
      hasPreference: false,
    };
  }

  const rawParts = normalized
    .split(",")
    .map((part) => part.trim())
    .filter(Boolean);
  const coreParts = rawParts.length > 3 ? rawParts.slice(-3) : rawParts;
  const countryParts = new Set<string>();
  const nonCountryParts = new Set<string>();

  if (coreParts.length > 0) {
    const lastPart = coreParts.at(-1);
    if (lastPart) {
      const canonicalLast = canonicalizeCountry(lastPart);
      const lastIsCountry =
        role === "trial"
          ? coreParts.length >= 3 || Boolean(canonicalLast)
          : coreParts.length === 1 || Boolean(canonicalLast);
      if (lastIsCountry) {
        countryParts.add(canonicalLast ?? lastPart);
      } else {
        nonCountryParts.add(lastPart);
      }
    }

    for (let i = 0; i < coreParts.length - 1; i += 1) {
      const part = coreParts[i];
      if (!part) continue;
      nonCountryParts.add(part);
      const canonicalCountry = canonicalizeCountry(part);
      if (role === "preferred" && canonicalCountry) {
        countryParts.add(canonicalCountry);
      }
    }

    if (coreParts.length === 1) {
      const onlyPart = coreParts[0];
      if (onlyPart) {
        nonCountryParts.add(onlyPart);
        const canonicalOnly = canonicalizeCountry(onlyPart);
        if (canonicalOnly) {
          countryParts.add(canonicalOnly);
        }
      }
    }
  }

  return {
    normalized,
    parts: coreParts,
    countryParts,
    nonCountryParts,
    hasPreference: true,
  };
}

function canonicalizeCountry(value: string): string | null {
  const normalized = normalizeLocationText(value);
  if (!normalized) {
    return null;
  }
  const canonical = COUNTRY_ALIAS_TO_CANONICAL.get(normalized);
  return canonical ?? null;
}

function normalizeLocationText(value: string): string {
  return value.toLowerCase().replace(/[.]/g, " ").replace(/\s+/g, " ").trim();
}

function countSetIntersection(left: Set<string>, right: Set<string>): number {
  if (left.size === 0 || right.size === 0) {
    return 0;
  }
  let matches = 0;
  for (const value of left) {
    if (right.has(value)) {
      matches += 1;
    }
  }
  return matches;
}

export function dedupeTrials(trials: ClinicalTrial[]): ClinicalTrial[] {
  const map = new Map<string, ClinicalTrial>();
  for (const trial of trials) {
    if (!trial.nct_id) continue;
    const key = trial.nct_id.toUpperCase();
    const existing = map.get(key);
    const trialDisease = trial.diseaseMatchFactor ?? 1;
    const existingDisease = existing?.diseaseMatchFactor ?? 1;
    if (
      !existing ||
      trialDisease > existingDisease ||
      (trialDisease === existingDisease &&
        (trial.fitScore ?? 0) > (existing.fitScore ?? 0))
    ) {
      map.set(key, trial);
    }
  }
  return Array.from(map.values());
}

export function compareTrials(a: ClinicalTrial, b: ClinicalTrial): number {
  const statusPriority =
    getStatusPriority(a.statusKey) - getStatusPriority(b.statusKey);
  if (statusPriority !== 0) {
    return statusPriority;
  }
  const diseasePriority =
    (b.diseaseMatchFactor ?? 1) - (a.diseaseMatchFactor ?? 1);
  if (diseasePriority !== 0) {
    return diseasePriority;
  }
  return (b.fitScore ?? 0) - (a.fitScore ?? 0);
}

function getStatusPriority(statusKey?: string): number {
  if (!statusKey) return 4;
  if (statusKey === "recruiting") return 0;
  if (statusKey === "not yet recruiting") return 1;
  if (statusKey === "enrolling by invitation") return 2;
  if (statusKey === "active not recruiting") return 3;
  return 4;
}

function isRecruitingStatus(statusKey?: string): boolean {
  if (!statusKey) return false;
  return trialRecruitment(statusKey) === "open";
}

export function normalizeAge(value: unknown): number | undefined {
  if (typeof value !== "number") return undefined;
  if (!Number.isFinite(value) || value < 0 || value > 130) return undefined;
  return Math.round(value);
}
