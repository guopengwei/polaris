import {
  fetchRegistryPage,
  registryPageUrl,
  registryStudiesUrl,
} from "~/lib/clinical-trials-gov-client";
import type {
  RegistryVersion,
  RetrievalLaneResult,
} from "~/lib/trial-candidate-assessment";

const FIELDS = [
  "protocolSection.identificationModule",
  "protocolSection.descriptionModule",
  "protocolSection.sponsorCollaboratorsModule",
  "protocolSection.statusModule",
  "protocolSection.designModule",
  "protocolSection.armsInterventionsModule",
  "protocolSection.eligibilityModule",
  "protocolSection.contactsLocationsModule",
  "protocolSection.conditionsModule",
].join(",");

export interface ClinicalTrialsGovDiscoveryPlan {
  diseaseTerms: string[];
  subtypeTerms: string[];
  expansionTerms?: string[];
  maxPagesPerLane: number;
  pageSize?: number;
  maxRetries?: number;
}

interface QueryLane {
  id: string;
  condition: string;
  term?: string;
}

type Fetcher = typeof fetch;

const GENERIC_CONDITION_SEGMENTS = new Set(["cancer"]);

function normalizeConditionQuery(value: string): string {
  return value.normalize("NFKC").replace(/\s+/gu, " ").trim();
}

function conditionQueryKey(value: string): string {
  return value.toLocaleLowerCase("en-US");
}

function isSignificantConditionSegment(value: string): boolean {
  if (GENERIC_CONDITION_SEGMENTS.has(conditionQueryKey(value))) return false;
  const words = value.match(/[\p{Letter}\p{Number}]+/gu) ?? [];
  const compactLength = words.join("").length;
  const containsNonAscii = Array.from(value).some(
    (character) => (character.codePointAt(0) ?? 0) > 127,
  );
  return (
    (containsNonAscii && compactLength >= 4) ||
    (words.length >= 2 && compactLength >= 8) ||
    compactLength >= 12
  );
}

export function planClinicalTrialsGovConditionQueries(
  label: string,
): Pick<ClinicalTrialsGovDiscoveryPlan, "diseaseTerms" | "subtypeTerms"> {
  const completeLabel = normalizeConditionQuery(label);
  const seen = new Set<string>();
  const diseaseTerms = completeLabel
    .split(/[()[\]/|,;]+/u)
    .map(normalizeConditionQuery)
    .filter((segment) => {
      const key = conditionQueryKey(segment);
      if (!isSignificantConditionSegment(segment) || seen.has(key)) {
        return false;
      }
      seen.add(key);
      return true;
    });
  if (diseaseTerms.length === 0) {
    return { diseaseTerms: [completeLabel], subtypeTerms: [] };
  }
  return {
    diseaseTerms,
    subtypeTerms: seen.has(conditionQueryKey(completeLabel))
      ? []
      : [completeLabel],
  };
}

function cleanTerms(values: string[]): string[] {
  const seen = new Set<string>();
  return values.map(normalizeConditionQuery).filter((value) => {
    const key = conditionQueryKey(value);
    if (!value || seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

export function planClinicalTrialsGovLanes(
  plan: ClinicalTrialsGovDiscoveryPlan,
): QueryLane[] {
  const diseaseTerms = cleanTerms(plan.diseaseTerms);
  const subtypeTerms = cleanTerms(plan.subtypeTerms);
  if (diseaseTerms.length === 0) throw new Error("broad-disease-lane-required");
  if (!Number.isInteger(plan.maxPagesPerLane) || plan.maxPagesPerLane < 1) {
    throw new Error("invalid-lane-page-limit");
  }
  return [
    ...diseaseTerms.map((condition, index) => ({
      id: `broad-disease-${index + 1}`,
      condition,
    })),
    ...subtypeTerms.map((condition, index) => ({
      id: `subtype-${index + 1}`,
      condition,
    })),
    ...cleanTerms(plan.expansionTerms ?? []).map((term, index) => ({
      id: `optional-expansion-${index + 1}`,
      condition: diseaseTerms[0] ?? "",
      term,
    })),
  ];
}

function stableJson(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(stableJson).join(",")}]`;
  if (value && typeof value === "object") {
    return `{${Object.entries(value)
      .sort(([left], [right]) => left.localeCompare(right))
      .map(([key, child]) => `${JSON.stringify(key)}:${stableJson(child)}`)
      .join(",")}}`;
  }
  return JSON.stringify(value) ?? "null";
}

async function digest(value: unknown): Promise<string> {
  const bytes = new TextEncoder().encode(stableJson(value));
  const result = await crypto.subtle.digest("SHA-256", bytes);
  return `sha256:${Array.from(new Uint8Array(result), (byte) =>
    byte.toString(16).padStart(2, "0"),
  ).join("")}`;
}

function object(value: unknown): Record<string, unknown> {
  return value && typeof value === "object"
    ? (value as Record<string, unknown>)
    : {};
}

function strings(value: unknown): string[] {
  return Array.isArray(value)
    ? value.filter((item): item is string => typeof item === "string")
    : [];
}

function text(value: unknown): string | undefined {
  return typeof value === "string" && value.trim() ? value.trim() : undefined;
}

function freshness(updatedAt: string | undefined, retrievedAt: string) {
  if (!updatedAt) return "unavailable" as const;
  const ageDays =
    (Date.parse(retrievedAt) - Date.parse(updatedAt)) / (24 * 60 * 60 * 1000);
  if (!Number.isFinite(ageDays)) return "unavailable" as const;
  if (ageDays < 0) return "unavailable" as const;
  if (ageDays <= 7) return "current" as const;
  if (ageDays <= 30) return "aging" as const;
  return "stale" as const;
}

export function parseClinicalTrialsGovCriteria(input: {
  nctId: string;
  eligibilityText: string | undefined;
}) {
  if (!input.eligibilityText) return [];
  const sourceText = input.eligibilityText;
  const parsingText = sourceText
    .replace(/\\r\\n/gu, "\n")
    .replace(/\\n/gu, "\n");
  const lines = parsingText.split(/\r?\n/);
  let kind: "inclusion" | "exclusion" = "inclusion";
  let assessmentScope: "assessed" | "audit-only" = "assessed";
  const criteria: Array<{
    id: string;
    kind: "inclusion" | "exclusion";
    text: string;
    logic: "all" | "compound";
    sourceText: string;
    groupId: string;
    groupSourceText: string;
    logicSourceText: string;
    sequence: number;
    assessmentScope?: "audit-only";
  }> = [];
  const heading = (line: string) =>
    line
      .replace(/^\s*(?:\\?[-*•]|\(?\d+[.)])\s*/u, "")
      .replace(/[:：]\s*$/u, "")
      .trim();
  const isBullet = (line: string) =>
    /^\s*(?:\\?[-*•]|\(?\d+[.)]|[a-z][.)])\s+/iu.test(line);
  const criterionLogic = (value: string): "all" | "compound" =>
    /\b(?:and|or|unless|except|either|neither)\b|[;；]/iu.test(value)
      ? "compound"
      : "all";
  let pending: { sourceLines: string[]; normalized: string[] } | null = null;
  const flush = () => {
    if (!pending) return;
    const normalized = pending.normalized.join(" ").trim();
    const authored = pending.sourceLines.join("\n");
    pending = null;
    if (!normalized) return;
    criteria.push({
      id: `${input.nctId}:eligibility:${criteria.length + 1}`,
      kind,
      text: normalized,
      logic: criterionLogic(normalized),
      sourceText: authored,
      groupId: `${input.nctId}:eligibility:${assessmentScope === "assessed" ? kind : "audit-only"}`,
      groupSourceText: sourceText,
      logicSourceText: authored,
      sequence: criteria.length + 1,
      ...(assessmentScope === "audit-only"
        ? { assessmentScope: "audit-only" as const }
        : {}),
    });
  };
  for (const sourceLine of lines) {
    const line = heading(sourceLine);
    if (/^(?:key\s+)?inclusion(?:\s+criteria)?$/iu.test(line)) {
      flush();
      kind = "inclusion";
      assessmentScope = "assessed";
      continue;
    }
    if (/^(?:key\s+)?exclusion(?:\s+criteria)?$/iu.test(line)) {
      flush();
      kind = "exclusion";
      assessmentScope = "assessed";
      continue;
    }
    if (
      /^(?:elimination|post[- ]?enrollment|withdrawal|discontinuation)(?:\s+criteria)?$/iu.test(
        line,
      )
    ) {
      flush();
      assessmentScope = "audit-only";
      continue;
    }
    if (!sourceLine.trim()) {
      flush();
      continue;
    }
    const normalized = sourceLine
      .replace(/^\s*(?:\\?[-*•]|\(?\d+[.)]|[a-z][.)])\s*/iu, "")
      .trim();
    if (isBullet(sourceLine) || !pending) {
      flush();
      pending = { sourceLines: [sourceLine], normalized: [normalized] };
    } else {
      pending.sourceLines.push(sourceLine);
      pending.normalized.push(normalized);
    }
  }
  flush();
  return criteria.length > 0
    ? criteria
    : [
        {
          id: `${input.nctId}:eligibility:1`,
          kind: "inclusion" as const,
          text: sourceText,
          logic: "compound" as const,
          sourceText,
          groupId: `${input.nctId}:eligibility:inclusion`,
          groupSourceText: sourceText,
          logicSourceText: sourceText,
          sequence: 1,
        },
      ];
}

async function mapStudy(
  raw: unknown,
  retrievedAt: string,
): Promise<RegistryVersion | null> {
  const study = object(raw);
  const protocol = object(study.protocolSection);
  const identification = object(protocol.identificationModule);
  const description = object(protocol.descriptionModule);
  const sponsors = object(protocol.sponsorCollaboratorsModule);
  const nctId = text(identification.nctId);
  if (!nctId) return null;
  const status = object(protocol.statusModule);
  const design = object(protocol.designModule);
  const arms = object(protocol.armsInterventionsModule);
  const eligibility = object(protocol.eligibilityModule);
  const contacts = object(protocol.contactsLocationsModule);
  const conditions = object(protocol.conditionsModule);
  const payloadDigest = await digest(study);
  const sourceUpdatedAt = text(object(status.lastUpdatePostDateStruct).date);
  const interventions = Array.isArray(arms.interventions)
    ? arms.interventions.map((rawIntervention) => {
        const intervention = object(rawIntervention);
        return {
          sourceName: text(intervention.name) ?? "Unnamed intervention",
          type: text(intervention.type) ?? "OTHER",
          modalities: text(intervention.type)
            ? [String(intervention.type)]
            : [],
          mechanisms: [],
          targets: [],
          combination: false,
          provenance: `${nctId}#protocolSection.armsInterventionsModule.interventions`,
        };
      })
    : [];
  const sites = Array.isArray(contacts.locations)
    ? contacts.locations.map((rawLocation, index) => {
        const location = object(rawLocation);
        const facility = text(location.facility);
        const geolocation = object(location.geoPoint);
        const rawContacts = Array.isArray(location.contacts)
          ? location.contacts
          : [];
        return {
          id: `${nctId}:site:${index + 1}`,
          name: facility ?? "Unnamed registry site",
          status: text(location.status) ?? "UNKNOWN",
          country: text(location.country),
          region: text(location.state),
          city: text(location.city),
          latitude:
            typeof geolocation.lat === "number" ? geolocation.lat : undefined,
          longitude:
            typeof geolocation.lon === "number" ? geolocation.lon : undefined,
          precision: facility ? ("exact" as const) : ("city" as const),
          remoteParticipation: "unknown" as const,
          contacts: rawContacts.map((rawContact, contactIndex) => {
            const contact = object(rawContact);
            return {
              id: `${nctId}:site:${index + 1}:contact:${contactIndex + 1}`,
              role: text(contact.role),
              name: text(contact.name),
              email: text(contact.email),
              phone: text(contact.phone),
              source: "ClinicalTrials.gov",
              retrievedAt,
            };
          }),
        };
      })
    : [];
  const eligibilityText =
    typeof eligibility.eligibilityCriteria === "string" &&
    eligibility.eligibilityCriteria.trim()
      ? eligibility.eligibilityCriteria
      : undefined;
  // Keep one verbatim eligibility source per version. Line boundaries
  // may be escaped in the upstream text, so index in the original string.
  let cursor = 0;
  const criteria = parseClinicalTrialsGovCriteria({
    nctId,
    eligibilityText,
  }).map(({ groupSourceText: _group, ...criterion }) => {
    if (!eligibilityText) return criterion;
    const lines = criterion.sourceText.split("\n");
    let start = -1;
    for (const line of lines) {
      const offset = eligibilityText.indexOf(line, cursor);
      if (offset < 0) throw new Error("trial-criterion-source-mismatch");
      if (start < 0) start = offset;
      cursor = offset + line.length;
    }
    return { ...criterion, sourceSpan: { start, end: cursor } };
  });
  return {
    id: `ClinicalTrials.gov:${nctId}:${payloadDigest}`,
    source: "ClinicalTrials.gov",
    sourceRecordId: nctId,
    title:
      text(identification.briefTitle) ??
      text(identification.officialTitle) ??
      nctId,
    briefSummary: text(description.briefSummary),
    detailedDescription: text(description.detailedDescription),
    sponsor: text(object(sponsors.leadSponsor).name),
    payloadDigest,
    retrievedAt,
    sourceUpdatedAt,
    freshness: freshness(sourceUpdatedAt, retrievedAt),
    recruitmentStatus: text(status.overallStatus),
    studyType: text(design.studyType),
    primaryPurpose: text(object(design.designInfo).primaryPurpose),
    rawDiseaseTerms: strings(conditions.conditions),
    diseaseAnnotations: strings(conditions.conditions).map((label) => ({
      label,
      terminologyVersion: "source-unmapped/1",
      method: "curated" as const,
      state: "unmapped" as const,
      evidence: `${nctId}#protocolSection.conditionsModule.conditions`,
    })),
    phases: strings(design.phases),
    interventions,
    sites,
    criteria,
    rawEligibilityText: eligibilityText,
  };
}

export async function retrieveClinicalTrialsGovLanes(input: {
  plan: ClinicalTrialsGovDiscoveryPlan;
  retrievedAt: string;
  fetcher?: Fetcher;
}): Promise<RetrievalLaneResult[]> {
  const fetcher = input.fetcher ?? fetch;
  const pageSize = Math.max(1, Math.min(100, input.plan.pageSize ?? 100));
  const lanes = planClinicalTrialsGovLanes(input.plan);
  const maxRetries = Math.max(0, Math.min(5, input.plan.maxRetries ?? 2));
  const results: RetrievalLaneResult[] = [];
  for (const lane of lanes) {
    const records: RegistryVersion[] = [];
    let pageToken: string | undefined;
    let pagesFetched = 0;
    let failure: string | null = null;
    let retries = 0;
    let stoppingReason: RetrievalLaneResult["stoppingReason"] =
      "source-exhausted";
    try {
      do {
        const url = registryPageUrl(registryStudiesUrl, {
          format: "json",
          pageSize: String(pageSize),
          fields: FIELDS,
          "query.cond": lane.condition,
          "query.term": lane.term || undefined,
          pageToken,
        });
        const payload = await fetchRegistryPage(url, {
          fetcher,
          userAgent: "Polaris-TrialCandidateAssessment/1.0",
          attempts: maxRetries + 1,
          onRetry: () => {
            retries += 1;
          },
        });
        pagesFetched += 1;
        for (const study of payload.studies) {
          const version = await mapStudy(study, input.retrievedAt);
          if (!version) throw new Error("invalid-registry-study");
          records.push(version);
        }
        pageToken = text(payload.nextPageToken);
        if (pageToken && pagesFetched >= input.plan.maxPagesPerLane) {
          stoppingReason = "declared-limit";
          break;
        }
      } while (pageToken);
    } catch (error) {
      failure = error instanceof Error ? error.message : "upstream-failure";
      stoppingReason = "upstream-failure";
    }
    results.push({
      id: lane.id,
      normalizedQueryDigest: await digest({
        source: "ClinicalTrials.gov",
        condition: lane.condition.toLocaleLowerCase("en-US"),
        term: lane.term?.toLocaleLowerCase("en-US") ?? null,
      }),
      pagesFetched,
      records,
      retries,
      stoppingReason,
      failure,
    });
  }
  return results;
}
