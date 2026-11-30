import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { ClinicalTrialResultsExperience } from "~/components/dashboard/trials/clinical-trial-results-experience";
import type {
  AssessmentPresentation,
  CandidatePresentation,
  CandidatePresentationPage,
} from "~/lib/trial-candidate-assessment/contracts";
import { render } from "./utils/render";

function candidate(id: string): CandidatePresentation {
  return {
    id,
    title: id,
    clusterId: id,
    registryVersionId: id,
    nctId: id,
    sourceUrl: null,
    relevanceScore: null,
    registryUpdatedAt: null,
    sourceLabel: "registry",
    reviewTier: null,
    tierReasons: [],
    unknowns: [],
    conflicts: [],
    criterionFindings: [],
    orderingFactors: [],
    interventions: [],
    phases: [],
    sites: [],
    freshness: "current",
    featured: false,
    accountingState: "featured",
    accountingReason: "",
    safeNextAction: "Review with care team",
  };
}
function presentation(
  patientId: string,
  assessmentId: string,
): AssessmentPresentation {
  return {
    patientId,
    assessmentId,
    contractVersion: "trial-candidate-assessment/5",
    lifecycle: "stale",
    snapshotId: "snapshot",
    snapshotCreatedAt: "2026-08-12",
    audience: "patient",
    safetyNotice: "For discussion",
    coverageSummary: "",
    sourceWarnings: [],
    portfolio: [],
    candidatePage: {
      items: [candidate(patientId)],
      total: 2,
      nextCursor: "more",
    },
    actions: ["view-candidate", "shortlist-candidate"],
    reviewHistory: [],
  };
}
function captureRequests() {
  const requests: {
    url: URL;
    signal: AbortSignal;
    finish: (items: string[], cursor?: string | null) => void;
  }[] = [];
  vi.stubGlobal(
    "fetch",
    (input: string, init: RequestInit) =>
      new Promise<Response>((resolve) => {
        if (!init.signal) throw new Error("Missing browse abort signal");
        requests.push({
          url: new URL(input, "https://example.test"),
          signal: init.signal,
          finish: (items, nextCursor = null) =>
            resolve(
              Response.json({
                items: items.map(candidate),
                total: items.length,
                nextCursor,
              } satisfies CandidatePresentationPage),
            ),
        });
      }),
  );
  return requests;
}
afterEach(() => vi.unstubAllGlobals());
it.each([
  ["B", "assessment"],
  ["A", "other"],
])(
  "discards late pagination after changing to %s/%s",
  async (patient, assessment) => {
    const requests = captureRequests();
    const root = render(
      <ClinicalTrialResultsExperience
        presentation={presentation("A", "assessment")}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: /load more/i }));
    const old = requests[0];
    if (!old) throw new Error("Expected original page request");
    root.rerender(
      <ClinicalTrialResultsExperience
        presentation={presentation(patient, assessment)}
      />,
    );
    expect(old.signal.aborted).toBe(true);
    await act(async () => old.finish(["obsolete"]));
    expect(screen.queryByRole("heading", { name: "obsolete" })).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: /load more/i }));
    const current = requests[1];
    if (!current) throw new Error("Expected current page request");
    expect(current.url.pathname).toBe(
      `/api/patients/${patient}/trial-candidate-assessments/${assessment}/candidates`,
    );
    await act(async () => current.finish(["new"]));
    expect(screen.getByRole("heading", { name: "new" })).toBeTruthy();
    expect(screen.queryByRole("button", { name: /load more/i })).toBeNull();
  },
);
it("starts filtered browsing without the prior cursor and keeps empty search results resettable", async () => {
  const requests = captureRequests();
  render(
    <ClinicalTrialResultsExperience
      presentation={presentation("A", "assessment")}
    />,
  );
  fireEvent.click(screen.getByRole("button", { name: /load more/i }));
  const old = requests[0];
  if (!old) throw new Error("Expected original page request");
  const search = screen.getByRole("searchbox");
  fireEvent.change(search, { target: { value: "missing" } });
  expect(old.signal.aborted).toBe(true);
  await waitFor(() => expect(requests).toHaveLength(2));
  const filtered = requests[1];
  if (!filtered) throw new Error("Expected filtered page");
  expect(filtered.url.searchParams.get("query")).toBe("missing");
  expect(filtered.url.searchParams.has("cursor")).toBe(false);
  await act(async () => filtered.finish([]));
  await act(async () => old.finish(["stale"]));
  expect(screen.queryByRole("heading", { name: "stale" })).toBeNull();
  fireEvent.click(
    screen.getAllByRole("button", { name: /reset/i })[0] as HTMLElement,
  );
  expect(screen.getByRole("heading", { name: "A" })).toBeTruthy();
});

it("resets pagination when the local criterion filter changes without changing the wire query", async () => {
  const requests = captureRequests();
  render(
    <ClinicalTrialResultsExperience
      presentation={presentation("A", "assessment")}
    />,
  );
  fireEvent.change(screen.getByRole("searchbox"), { target: { value: "A" } });
  await waitFor(() => expect(requests).toHaveLength(1));
  const first = requests[0];
  if (!first) throw new Error("Expected filtered page");
  await act(async () => first.finish(["A"], "cursor-A"));
  fireEvent.click(screen.getByRole("button", { name: /load more/i }));
  const more = requests[1];
  if (!more) throw new Error("Expected pagination request");
  const select = screen
    .getAllByRole("combobox")
    .find((node) => node.querySelector('option[value="clear"]'));
  if (!select) throw new Error("Expected criterion filter");
  fireEvent.change(select, { target: { value: "clear" } });
  expect(more.signal.aborted).toBe(true);
  await waitFor(() => expect(requests).toHaveLength(3));
  const reset = requests[2];
  if (!reset) throw new Error("Expected new first page");
  expect(reset.url.href).toBe(first.url.href);
  await act(async () => reset.finish(["A"]));
  await act(async () => more.finish(["A-obsolete"]));
  expect(screen.queryByRole("heading", { name: "A-obsolete" })).toBeNull();
});
