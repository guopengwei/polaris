import type { EncryptedLlmCache } from "@workers/shared/llm-cache";
import type { Logger } from "~/lib/observability/logger";
import { MAX_LOCATION_SUMMARY_ITEMS } from "./constants";
import { loadRegistryPage } from "./registry-cache";
import type { ClinicalTrial, ClinicalTrialsApiResponse } from "./types";

function formatLocation(locations: any[] | undefined): string {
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
    registryUpdatedAt:
      typeof status?.studyFirstSubmitDate === "string" ||
      typeof status?.studyFirstSubmitDate === "object"
        ? (status?.lastUpdateSubmitDate ??
          status?.lastUpdatePostDateStruct?.date ??
          status?.studyFirstSubmitDate)
        : undefined,
  };
}
export class TrialRegistrySource {
  private readonly maxRetries = 3;
  private readonly requestTimeout = 30000;
  constructor(
    private readonly logger: Logger,
    private readonly cache?: EncryptedLlmCache,
  ) {}
  async fetchTrialByNctId(nctId: string): Promise<ClinicalTrial | null> {
    const url = new URL("https://clinicaltrials.gov/api/v2/studies");
    url.searchParams.set("format", "json");
    url.searchParams.set("query.id", nctId);
    url.searchParams.set(
      "fields",
      [
        "protocolSection.identificationModule",
        "protocolSection.statusModule",
        "protocolSection.designModule",
        "protocolSection.armsInterventionsModule",
        "protocolSection.sponsorCollaboratorsModule",
        "protocolSection.eligibilityModule",
        "protocolSection.contactsLocationsModule",
        "protocolSection.conditionsModule",
      ].join(","),
    );

    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), this.requestTimeout);
      const response = await fetch(url.toString(), {
        signal: controller.signal,
        headers: {
          "User-Agent": "Polaris-TrialMatcher/1.0 (+https://polaris.dpath.ai)",
          Accept: "application/json",
        },
      });
      clearTimeout(timeout);

      if (!response.ok) {
        this.logger.warn("ClinicalTrials.gov fetch failed", {
          nctId,
          status: response.status,
        });
        return null;
      }

      const data = (await response.json()) as {
        studies?: Array<Record<string, unknown>>;
      };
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
    let lastError: Error | null = null;
    for (let attempt = 0; attempt < this.maxRetries; attempt += 1) {
      try {
        const urlObject = new URL(url);
        if (options?.pageToken) {
          urlObject.searchParams.set("pageToken", options.pageToken);
        } else {
          urlObject.searchParams.delete("pageToken");
        }

        const data = await loadRegistryPage(
          this.cache,
          urlObject.toString(),
          async () => {
            const controller = new AbortController();
            const timeout = setTimeout(
              () => controller.abort(),
              this.requestTimeout,
            );
            const response = await fetch(urlObject.toString(), {
              signal: controller.signal,
              headers: {
                "User-Agent":
                  "Polaris-TrialMatcher/1.0 (+https://polaris.dpath.ai)",
                Accept: "application/json",
              },
            });
            clearTimeout(timeout);

            if (!response.ok) {
              throw new Error(
                `ClinicalTrials.gov responded with ${response.status}`,
              );
            }

            return (await response.json()) as ClinicalTrialsApiResponse;
          },
        );
        const trials = (data.studies ?? []).flatMap((study) => {
          const trial = mapStudyToTrial(study, options?.originTag);
          return trial ? [trial] : [];
        });
        return { trials, nextPageToken: data.nextPageToken };
      } catch (error) {
        lastError = error instanceof Error ? error : new Error(String(error));
        await this.delay((attempt + 1) * 500);
      }
    }

    throw lastError ?? new Error("ClinicalTrials.gov fetch failed");
  }
  private async delay(ms: number): Promise<void> {
    await new Promise((resolve) => setTimeout(resolve, ms));
  }
}
