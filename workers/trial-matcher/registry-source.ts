import type { EncryptedLlmCache } from "@workers/shared/llm-cache";
import {
  fetchRegistryPage,
  registryPageUrl,
  registryStudiesUrl,
} from "~/lib/clinical-trials-gov-client";
import type { Logger } from "~/lib/observability/logger";
import { MAX_LOCATION_SUMMARY_ITEMS } from "./constants";
import { loadRegistryPage } from "./registry-cache";
import type { ClinicalTrial } from "./types";

function formatLocation(
  locations: Record<string, unknown>[] | undefined,
): string {
  if (!Array.isArray(locations) || locations.length === 0) {
    return "Not specified";
  }

  const summaries: string[] = [];
  const seen = new Set<string>();
  for (const entry of locations) {
    if (!entry) continue;
    const parts: string[] = [];
    if (typeof entry.city === "string" && entry.city.trim()) {
      parts.push(entry.city.trim());
    }
    if (typeof entry.state === "string" && entry.state.trim()) {
      parts.push(entry.state.trim());
    }
    if (typeof entry.country === "string" && entry.country.trim()) {
      parts.push(entry.country.trim());
    }
    if (
      parts.length === 0 &&
      typeof entry.facility === "string" &&
      entry.facility.trim()
    ) {
      parts.push(entry.facility.trim());
    }
    const summary = parts.join(", ");
    const key = summary.toLowerCase();
    if (summary && !seen.has(key)) {
      summaries.push(summary);
      seen.add(key);
    }
  }

  if (summaries.length === 0) {
    return "Not specified";
  }
  const visible = summaries.slice(0, MAX_LOCATION_SUMMARY_ITEMS);
  const remainder = summaries.length - visible.length;
  return remainder > 0
    ? `${visible.join("; ")}; +${remainder} more`
    : visible.join("; ");
}

function formatPhase(phases: unknown): string | undefined {
  if (!Array.isArray(phases)) {
    return undefined;
  }
  const normalized = phases
    .map((phase) => formatPhaseValue(phase))
    .filter((phase): phase is string => Boolean(phase));
  if (normalized.length === 0) {
    return undefined;
  }
  return Array.from(new Set(normalized)).join("/");
}

function formatPhaseValue(value: unknown): string | null {
  if (typeof value !== "string") {
    return null;
  }
  const normalized = value.trim().toUpperCase();
  const labels: Record<string, string> = {
    EARLY_PHASE1: "Early Phase 1",
    PHASE1: "Phase 1",
    PHASE1_PHASE2: "Phase 1/Phase 2",
    PHASE2: "Phase 2",
    PHASE2_PHASE3: "Phase 2/Phase 3",
    PHASE3: "Phase 3",
    PHASE4: "Phase 4",
    NA: "Not Applicable",
  };
  return labels[normalized] ?? null;
}

function formatSponsor(sponsorModule: unknown): string | undefined {
  if (!sponsorModule || typeof sponsorModule !== "object") {
    return undefined;
  }
  const leadSponsor = (sponsorModule as { leadSponsor?: unknown }).leadSponsor;
  if (!leadSponsor || typeof leadSponsor !== "object") {
    return undefined;
  }
  const name = (leadSponsor as { name?: unknown }).name;
  return typeof name === "string" && name.trim() ? name.trim() : undefined;
}

function normalizeTrialSex(
  value: unknown,
): "male" | "female" | "all" | "unknown" {
  if (typeof value !== "string") {
    return "unknown";
  }
  const normalized = value.trim().toLowerCase();
  if (normalized === "male") return "male";
  if (normalized === "female") return "female";
  if (normalized === "all" || normalized === "both") return "all";
  return "unknown";
}

export function parseCtgovAge(value: string | null | undefined): number | null {
  if (!value || typeof value !== "string") {
    return null;
  }
  const normalized = value.trim().toLowerCase();
  if (normalized === "n/a" || normalized === "none") {
    return null;
  }
  const match = normalized.match(/(\d+)\s*(year|month|week|day)/);
  if (!match) {
    return null;
  }
  const amount = Number.parseInt(match[1] ?? "", 10);
  if (!Number.isFinite(amount)) {
    return null;
  }
  const unit = match[2];
  switch (unit) {
    case "year":
      return amount;
    case "month":
      return amount / 12;
    case "week":
      return amount / 52.1429;
    case "day":
      return amount / 365.2425;
    default:
      return amount;
  }
}

function normalizeStatusKey(value: string | null | undefined): string {
  if (!value || typeof value !== "string") {
    return "unknown";
  }
  return value.replace(/[_-]+/g, " ").replace(/\s+/g, " ").trim().toLowerCase();
}

function formatStatusLabel(value: string | null | undefined): string {
  if (!value || typeof value !== "string") {
    return "Unknown";
  }
  const normalized = value.replace(/[_-]+/g, " ").toLowerCase();
  return normalized.replace(/\b\w/g, (char) => char.toUpperCase());
}

export function mapStudyToTrial(
  // biome-ignore lint/suspicious/noExplicitAny: External API response structure
  study: any,
  originTag?: string,
): ClinicalTrial | null {
  const protocol = study.protocolSection;
  const identification = protocol?.identificationModule;
  const status = protocol?.statusModule;
  const design = protocol?.designModule;
  const armsInterventions = protocol?.armsInterventionsModule;
  const sponsorCollaborators = protocol?.sponsorCollaboratorsModule;
  const eligibility = protocol?.eligibilityModule;
  const locations = protocol?.contactsLocationsModule?.locations;
  const conditions = protocol?.conditionsModule?.conditions;

  const nctId = identification?.nctId;
  if (!nctId) {
    return null;
  }

  const title =
    identification?.officialTitle ||
    identification?.briefTitle ||
    "Untitled trial";

  const location = formatLocation(locations);
  const siteField = (raw: unknown) =>
    typeof raw === "string" && raw.trim() ? raw.trim() : undefined;
  const sites: ClinicalTrial["sites"] = Array.isArray(locations)
    ? locations.filter(Boolean).map((site) => ({
        facility: siteField(site.facility),
        city: siteField(site.city),
        region: siteField(site.state),
        country: siteField(site.country),
        status: normalizeStatusKey(site.status),
      }))
    : [];
  const normalizedStatus = normalizeStatusKey(status?.overallStatus);
  const phase = formatPhase(design?.phases);
  const sponsor = formatSponsor(sponsorCollaborators);

  const studyType =
    typeof design?.studyType === "string" ? design.studyType.trim() : null;
  const primaryPurpose =
    typeof design?.designInfo?.primaryPurpose === "string"
      ? design.designInfo.primaryPurpose.trim()
      : null;
  const interventionTypes = Array.isArray(armsInterventions?.interventions)
    ? armsInterventions.interventions
        .map((entry: unknown) => {
          if (!entry || typeof entry !== "object") return "";
          const record = entry as { type?: unknown };
          return typeof record.type === "string" ? record.type.trim() : "";
        })
        .filter(Boolean)
    : null;

  return {
    nct_id: nctId,
    title,
    status: formatStatusLabel(status?.overallStatus),
    statusKey: normalizedStatus,
    phase,
    sponsor,
    location,
    sites,
    eligibility_criteria:
      eligibility?.eligibilityCriteria ?? "No eligibility criteria provided.",
    conditions: Array.isArray(conditions) ? conditions : [],
    studyType: studyType || undefined,
    primaryPurpose: primaryPurpose || undefined,
    interventionTypes:
      interventionTypes && interventionTypes.length > 0
        ? interventionTypes
        : undefined,
    sex: normalizeTrialSex(eligibility?.sex),
    minAge: parseCtgovAge(eligibility?.minimumAge),
    maxAge: parseCtgovAge(eligibility?.maximumAge),
    originTag,
    registryUpdatedAt: [
      status?.lastUpdatePostDateStruct?.date,
      status?.lastUpdateSubmitDate,
      status?.studyFirstSubmitDate,
    ].find(
      (value) =>
        typeof value === "string" && Number.isFinite(Date.parse(value)),
    ),
  };
}
export class TrialRegistrySource {
  private readonly userAgent =
    "Polaris-TrialMatcher/1.0 (+https://polaris.dpath.ai)";
  constructor(
    private readonly logger: Logger,
    private readonly cache?: EncryptedLlmCache,
  ) {}
  async fetchTrialByNctId(nctId: string): Promise<ClinicalTrial | null> {
    const url = registryPageUrl(registryStudiesUrl, {
      format: "json",
      "query.id": nctId,
      fields: [
        "protocolSection.identificationModule",
        "protocolSection.statusModule",
        "protocolSection.designModule",
        "protocolSection.armsInterventionsModule",
        "protocolSection.sponsorCollaboratorsModule",
        "protocolSection.eligibilityModule",
        "protocolSection.contactsLocationsModule",
        "protocolSection.conditionsModule",
      ].join(","),
    });
    try {
      const data = await fetchRegistryPage(url, {
        userAgent: this.userAgent,
        attempts: 1,
      });
      const study = data.studies?.[0];
      if (!study) {
        return null;
      }

      return mapStudyToTrial(study, "single-assessment");
    } catch (error) {
      this.logger.warn("Failed to fetch trial by NCT ID", {
        nctId,
        error: error instanceof Error ? error.message : String(error),
      });
      return null;
    }
  }
  async fetchPage(
    url: string,
    options?: { pageToken?: string; originTag?: string },
  ): Promise<{ trials: ClinicalTrial[]; nextPageToken?: string }> {
    const pageUrl = registryPageUrl(url, { pageToken: options?.pageToken });
    const data = await loadRegistryPage(this.cache, pageUrl, () =>
      fetchRegistryPage(pageUrl, {
        userAgent: this.userAgent,
        attempts: 3,
        onRetry: (attempt) =>
          new Promise((resolve) => setTimeout(resolve, attempt * 500)),
      }),
    );
    const trials = (data.studies ?? []).flatMap((study) => {
      const trial = mapStudyToTrial(study, options?.originTag);
      if (!trial) throw new Error("invalid-registry-study");
      return [trial];
    });
    return { trials, nextPageToken: data.nextPageToken };
  }
}
