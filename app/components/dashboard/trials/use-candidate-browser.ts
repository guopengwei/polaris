import { useEffect, useMemo, useRef, useState } from "react";
import type {
  AssessmentPresentation,
  CandidatePresentation,
  CandidatePresentationPage,
  ScreeningOutlookState,
} from "~/lib/trial-candidate-assessment/contracts";
import { matchesTrialSites } from "~/lib/trial-recruitment";
export interface CandidateBrowseFilterState {
  query: string;
  recruitment: string;
  country: string;
  phase: string;
  freshness: string;
  criterionState: "all" | "clear" | "unresolved" | "conflicts";
  screeningOutlook: "all" | ScreeningOutlookState;
  maximumDistanceKm: string;
}

function buildCandidateBrowseUrl(input: {
  assessmentId: string;
  patientId: string;
  filters: CandidateBrowseFilterState;
  cursor?: string | null;
}): string {
  const { filters } = input;
  const parameters = new URLSearchParams({ pageSize: "10" });
  if (filters.query.trim()) parameters.set("query", filters.query.trim());
  if (filters.recruitment !== "all") {
    parameters.append("recruitmentStatus", filters.recruitment);
  }
  if (filters.country !== "all") parameters.append("country", filters.country);
  if (filters.phase !== "all") parameters.append("phase", filters.phase);
  if (filters.freshness !== "all") {
    parameters.append("freshness", filters.freshness);
  }
  if (filters.screeningOutlook !== "all") {
    parameters.append("screeningOutlook", filters.screeningOutlook);
  }
  if (filters.criterionState === "unresolved") {
    parameters.append("criterionState", "unknown");
  }
  if (filters.criterionState === "conflicts") {
    parameters.append("screeningOutlook", "known-conflict");
  }
  if (filters.maximumDistanceKm.trim()) {
    parameters.set("maximumDistanceKm", filters.maximumDistanceKm.trim());
  }
  if (input.cursor) parameters.set("cursor", input.cursor);
  return `/api/patients/${encodeURIComponent(input.patientId)}/trial-candidate-assessments/${encodeURIComponent(input.assessmentId)}/candidates?${parameters.toString()}`;
}

export function candidateCountries(candidate: CandidatePresentation): string[] {
  return Array.from(
    new Set(
      candidate.sites
        .map((site) => site.country?.trim())
        .filter((value): value is string => Boolean(value)),
    ),
  );
}

export function recruitmentStates(candidate: CandidatePresentation): string[] {
  return Array.from(
    new Set(candidate.sites.map((site) => site.status).filter(Boolean)),
  );
}

function criterionFilterMatches(
  candidate: CandidatePresentation,
  value: string,
): boolean {
  if (value === "all") return true;
  if (candidate.clinicalReviewWithheld) return value === "unresolved";
  if (value === "conflicts") return candidate.conflicts.length > 0;
  if (value === "unresolved") {
    return candidate.criterionFindings.some(
      (finding) => finding.state === "unknown",
    );
  }
  return (
    candidate.conflicts.length === 0 &&
    !candidate.criterionFindings.some((finding) => finding.state === "unknown")
  );
}

const initialFilters: CandidateBrowseFilterState = {
  query: "",
  recruitment: "all",
  country: "all",
  phase: "all",
  freshness: "all",
  criterionState: "all",
  screeningOutlook: "all",
  maximumDistanceKm: "",
};
export function useCandidateBrowser(presentation: AssessmentPresentation) {
  const [filters, setFilters] = useState(initialFilters);
  const { query, recruitment, country, phase, freshness, criterionState } =
    filters;
  function setFilter<K extends keyof CandidateBrowseFilterState>(
    key: K,
    value: CandidateBrowseFilterState[K],
  ) {
    setFilters((current) =>
      current[key] === value ? current : { ...current, [key]: value },
    );
  }
  const [serverPage, setServerPage] =
    useState<CandidatePresentationPage | null>(null);
  const candidates = serverPage?.items ?? presentation.candidatePage.items;
  const threeAnswerAssessment =
    presentation.contractVersion === "trial-candidate-assessment/5";
  const portfolioIds = useMemo(
    () => new Set(presentation.portfolio.map((candidate) => candidate.id)),
    [presentation.portfolio],
  );
  const [browseState, setBrowseState] = useState<"idle" | "loading" | "failed">(
    "idle",
  );

  const request = useRef<{
    controller: AbortController;
    loading: boolean;
  } | null>(null);
  const { patientId, assessmentId } = presentation;
  const filtered = Object.entries(filters).some(
    ([key, value]) =>
      value.trim() !== initialFilters[key as keyof CandidateBrowseFilterState],
  );
  useEffect(() => {
    const url = buildCandidateBrowseUrl({ patientId, assessmentId, filters });
    const controller = new AbortController();
    const active = threeAnswerAssessment && filtered;
    request.current = { controller, loading: active };
    setServerPage(null);
    setBrowseState(active ? "loading" : "idle");
    const timer = active
      ? window.setTimeout(async () => {
          try {
            const page = await fetchPage(url, controller.signal);
            if (controller.signal.aborted) return;
            setServerPage(page);
            setBrowseState("idle");
          } catch {
            if (!controller.signal.aborted) setBrowseState("failed");
          } finally {
            if (request.current?.controller === controller)
              request.current.loading = false;
          }
        }, 200)
      : undefined;
    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [patientId, assessmentId, filters, filtered, threeAnswerAssessment]);
  const page = serverPage ?? presentation.candidatePage;
  const nextCursor =
    filtered && threeAnswerAssessment && !serverPage ? null : page.nextCursor;
  async function loadMoreCandidates() {
    const epoch = request.current;
    if (
      !nextCursor ||
      !epoch ||
      epoch.loading ||
      epoch.controller.signal.aborted
    )
      return;
    epoch.loading = true;
    setBrowseState("loading");
    try {
      const next = await fetchPage(
        buildCandidateBrowseUrl({
          patientId,
          assessmentId,
          filters,
          cursor: nextCursor,
        }),
        epoch.controller.signal,
      );
      if (epoch.controller.signal.aborted) return;
      setServerPage((current) => {
        const previous = current?.items ?? presentation.candidatePage.items;
        const known = new Set(previous.map((item) => item.id));
        return {
          ...next,
          items: [
            ...previous,
            ...next.items.filter((item) => {
              if (known.has(item.id)) return false;
              known.add(item.id);
              return true;
            }),
          ],
        };
      });
      setBrowseState("idle");
    } catch {
      if (!epoch.controller.signal.aborted) setBrowseState("failed");
    } finally {
      epoch.loading = false;
    }
  }
  const options = useMemo(
    () => ({
      recruitment: Array.from(
        new Set(candidates.flatMap(recruitmentStates)),
      ).sort(),
      countries: Array.from(
        new Set(candidates.flatMap(candidateCountries)),
      ).sort(),
      phases: Array.from(
        new Set(candidates.flatMap((candidate) => candidate.phases)),
      ).sort(),
    }),
    [candidates],
  );
  const filteredCandidates = useMemo(() => {
    const normalizedQuery = query.trim().toLocaleLowerCase();
    return candidates.filter((candidate) => {
      const searchMatches =
        !normalizedQuery ||
        candidate.title.toLocaleLowerCase().includes(normalizedQuery) ||
        candidate.nctId.toLocaleLowerCase().includes(normalizedQuery);
      return (
        (!threeAnswerAssessment || !portfolioIds.has(candidate.id)) &&
        searchMatches &&
        matchesTrialSites(candidate.sites, {
          countries: country === "all" ? [] : [country],
          recruitmentStatuses: recruitment === "all" ? [] : [recruitment],
        }) &&
        (phase === "all" || candidate.phases.includes(phase)) &&
        (freshness === "all" || candidate.freshness === freshness) &&
        criterionFilterMatches(candidate, criterionState)
      );
    });
  }, [
    candidates,
    country,
    criterionState,
    freshness,
    phase,
    portfolioIds,
    query,
    recruitment,
    threeAnswerAssessment,
  ]);

  return {
    filters,
    setFilter,
    options,
    filteredCandidates,
    candidates,
    total: page.total,
    nextCursor,
    browseState,
    loadMoreCandidates,
    resetFilters: () => setFilters(initialFilters),
  };
}
async function fetchPage(
  url: string,
  signal: AbortSignal,
): Promise<CandidatePresentationPage> {
  const response = await fetch(url, {
    signal,
    headers: { Accept: "application/json" },
  });
  if (!response.ok) throw new Error("candidate-page-load-failed");
  return (await response.json()) as CandidatePresentationPage;
}
