import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { afterEach, describe, expect, it, vi } from "vitest";
import { PatientActionList } from "~/components/patient/attention/action-list";
import { en } from "~/lib/i18n/locales/en";
import { enAttention } from "~/lib/i18n/workspace-copy/en";
import type { PatientAction, PatientActions } from "~/lib/patient-actions";

vi.mock("~/lib/i18n/context", () => ({
  useTranslations: () => en,
  useI18n: () => ({ language: "en", direction: "ltr" }),
}));

afterEach(() => vi.restoreAllMocks());

const issue: PatientAction = {
  id: "document:lab",
  kind: "document",
  reasonCode: "missing_clinical_dates",
  sourceDocumentTitle: "Blood test — September 2025.jpg",
  group: "input",
  revision: 1,
  fingerprint: "test",
  affectedWork: [],
  sourceDocumentIds: ["lab"],
  canResolve: true,
  canRetry: false,
  canExclude: true,
  nextRetryAt: null,
  cost: 0,
  taskId: null,
  itemId: null,
  refreshId: null,
};
function show(overrides: Partial<PatientAction> = {}) {
  const actions: PatientActions = {
    patientId: "patient",
    issues: [{ ...issue, ...overrides }],
    counts: { input: 1, service: 0, resolved: 0, total: 1 },
    signature: "test",
  };
  render(
    <MemoryRouter
      initialEntries={["/dashboard/documents?status=manual_review"]}
    >
      <PatientActionList actions={actions} />
    </MemoryRouter>,
  );
}
describe("document attention presentation", () => {
  it("identifies the record, explains missing dates, and opens its review in context", () => {
    show();
    expect(screen.getByText(issue.sourceDocumentTitle ?? "")).toBeDefined();
    expect(screen.getAllByText("Confirm clinical dates")[0]).toBeDefined();
    expect(
      screen.getByText(/could not link some lab results or timeline events/),
    ).toBeDefined();
    expect(screen.queryByText(/Affected analyses/)).toBeNull();
    expect(
      screen
        .getByRole("link", { name: /Confirm clinical dates/ })
        .getAttribute("href"),
    ).toContain("status=manual_review&attention=document%3Alab");
  });
  it("keeps affected analyses when present and provides guidance for an unknown reason", () => {
    show({ reasonCode: "future_reason", affectedWork: ["guideline_analysis"] });
    expect(screen.getByText(/Affected analyses/)).toBeDefined();
    expect(screen.getByText(/Compare the extracted information/)).toBeDefined();
  });
});

it.each([
  ["resuming", "missing_clinical_dates"],
  ["saved_pending", "missing_clinical_dates"],
  ["saved", "manual_review"],
])(
  "closes %s review of %s without overwriting unrelated facts",
  async (state, reasonCode) => {
    const { createMemoryRouter, RouterProvider, Link } = await import(
      "react-router"
    );
    const { PatientResolutionPanel } = await import(
      "~/components/patient/attention/resolution-panel"
    );
    const { default: userEvent } = await import("@testing-library/user-event");
    const { fireEvent, waitFor } = await import("@testing-library/react");
    const submit = vi.fn();
    vi.spyOn(globalThis, "fetch").mockImplementation(async (_url, init) => {
      submit(JSON.parse(String(init?.body)));
      return Response.json({ success: true, state });
    });
    const details = {
      issue: { ...issue, reasonCode },
      evidence: [
        {
          documentId: "lab",
          title: issue.sourceDocumentTitle,
          text: "Source text",
          summary: "Test summary",
          contentType: "text/plain",
          entities: [],
          labResults: [],
          timelineEvents: [],
          documentDate: null,
        },
      ],
      candidates: [],
      recommendations: null,
      condition: null,
      draft: null,
    };
    const router = createMemoryRouter(
      [
        {
          path: "/dashboard/documents",
          element: (
            <>
              <a
                href="/dashboard/documents?attention=document%3Alab"
                hidden
                data-attention-trigger="document:lab"
              >
                Hidden duplicate
              </a>
              <Link
                data-attention-trigger="document:lab"
                to="?status=manual_review&attention=document%3Alab"
              >
                Open review
              </Link>
              <PatientResolutionPanel patientId="patient" />
            </>
          ),
        },
        {
          path: "/api/patients/patient/actions",
          loader: () => details,
          action: async ({ request }) => {
            submit(await request.json());
            return { success: true, state };
          },
        },
      ],
      { initialEntries: ["/dashboard/documents"] },
    );
    render(<RouterProvider router={router} />);
    const opener = screen.getByRole("link", { name: "Open review" });
    await userEvent.click(opener);
    if (reasonCode === "manual_review") {
      await screen.findByRole("heading", { name: enAttention.document });
      const button = screen.getByRole("button", {
        name: enAttention.saveReview,
      });
      expect(button.getAttribute("type")).toBe("submit");
      fireEvent.change(screen.getByLabelText("Diagnoses"), {
        target: { value: "Synthetic diagnosis" },
      });
      fireEvent.change(screen.getByLabelText("Reason"), {
        target: { value: "Synthetic review" },
      });
      await userEvent.click(button);
      await waitFor(() => expect(submit).toHaveBeenCalledOnce());
      expect(submit.mock.calls[0]?.[0]).toMatchObject({
        issueId: issue.id,
        intent: "resolve",
        decision: {
          type: "document",
          facts: { diagnoses: ["Synthetic diagnosis"] },
        },
      });
    } else {
      const date = await screen.findByLabelText("Date");
      expect(screen.queryByLabelText("Diagnoses")).toBeNull();
      expect(screen.queryByLabelText("Treatments")).toBeNull();
      expect(screen.queryByLabelText("Medications")).toBeNull();
      expect(screen.queryByLabelText("Reason")).toBeNull();
      expect((date as HTMLInputElement).value).toBe("");
      await userEvent.click(
        screen.getByRole("button", { name: "Confirm clinical dates" }),
      );
      expect(submit).not.toHaveBeenCalled();
      expect(date.getAttribute("aria-invalid")).toBe("true");
      fireEvent.change(date, { target: { value: "2025-09-16" } });
      await userEvent.click(screen.getByRole("checkbox"));
      await userEvent.click(
        screen.getByRole("button", { name: "Confirm clinical dates" }),
      );
      await waitFor(() => expect(submit).toHaveBeenCalledOnce());
      expect(screen.queryByRole("alert")).toBeNull();
      expect(submit.mock.calls[0]?.[0].decision).toEqual({
        type: "document_date",
        date: "2025-09-16",
        appliesToUndated: true,
      });
    }
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(router.state.location.search).toBe("?status=manual_review");
    await waitFor(() => expect(document.activeElement).toBe(opener));
    router.dispose();
  },
);

it("opens date review from a document row without triggering row navigation", async () => {
  const { DocumentReviewLink } = await import(
    "~/components/documents/document-review-link"
  );
  const { default: userEvent } = await import("@testing-library/user-event");
  const parentClick = vi.fn();
  render(
    <MemoryRouter
      initialEntries={[
        "/dashboard/managed-patients/p/documents?status=manual_review",
      ]}
    >
      <DocumentReviewLink
        documentId="doc"
        title="Lab.jpg"
        reason="missing_clinical_dates"
      />
    </MemoryRouter>,
  );
  document.addEventListener("click", parentClick);
  const link = screen.getByRole("link", {
    name: "Review dates: Lab.jpg",
  });
  expect(link.getAttribute("href")).toBe(
    "/dashboard/managed-patients/p/documents?status=manual_review&attention=document%3Adoc",
  );
  await userEvent.click(link);
  document.removeEventListener("click", parentClick);
  expect(parentClick).not.toHaveBeenCalled();
});

it("keeps diagnosis entries and the command key after a lost response", async () => {
  const { createMemoryRouter, RouterProvider } = await import("react-router");
  const { PatientResolutionPanel } = await import(
    "~/components/patient/attention/resolution-panel"
  );
  const { default: userEvent } = await import("@testing-library/user-event");
  const { waitFor } = await import("@testing-library/react");
  const requests: string[] = [];
  const transport = vi
    .spyOn(globalThis, "fetch")
    .mockImplementation(async (_url, init) => {
      requests.push(String(init?.body));
      if (requests.length === 1) throw new TypeError("Failed to fetch");
      return Response.json({ success: true, state: "resuming" });
    });
  const router = createMemoryRouter(
    [
      {
        path: "/dashboard/guidelines",
        element: (
          <main id="app-main-content" tabIndex={-1}>
            <button type="button" data-attention-trigger="review:condition">
              Review condition
            </button>
            <PatientResolutionPanel patientId="patient" />
          </main>
        ),
        errorElement: <p>Oops! Something went wrong</p>,
      },
      {
        path: "/api/patients/patient/actions",
        loader: () => ({
          issue: {
            ...issue,
            id: "review:condition",
            kind: "condition",
            reasonCode: "missing_condition_evidence",
          },
          evidence: [],
          candidates: [],
          recommendations: null,
          condition: null,
          draft: null,
        }),
        action: async ({ request }) =>
          fetch(request.url, { method: "POST", body: await request.text() }),
      },
    ],
    { initialEntries: ["/dashboard/guidelines?attention=review%3Acondition"] },
  );
  try {
    render(<RouterProvider router={router} />);
    // A direct link has no opener. The issue may still be visible until
    // revalidation moves it into the collapsed list of resolved actions.
    const transient = screen.getByText("Review condition");
    vi.spyOn(transient, "getClientRects").mockReturnValue([
      new DOMRect(0, 0, 100, 40),
    ] as unknown as DOMRectList);
    await userEvent.type(
      await screen.findByRole("textbox", { name: "Confirm diagnosis" }),
      "Example diagnosis",
    );
    await userEvent.click(
      screen.getByRole("radio", { name: "Personal knowledge" }),
    );
    await userEvent.type(
      screen.getByLabelText("Reason"),
      "Confirmed with my care team",
    );
    await userEvent.click(
      screen.getByRole("button", { name: "Confirm diagnosis" }),
    );
    await waitFor(() => expect(requests).toHaveLength(1));
    expect(await screen.findByRole("alert")).toBeDefined();
    expect(screen.queryByText("Oops! Something went wrong")).toBeNull();
    expect(
      (
        screen.getByRole("textbox", {
          name: "Confirm diagnosis",
        }) as HTMLInputElement
      ).value,
    ).toBe("Example diagnosis");
    await userEvent.click(
      screen.getByRole("button", { name: "Confirm diagnosis" }),
    );
    await waitFor(() => expect(requests).toHaveLength(2));
    expect(requests[0]).toBe(requests[1]);
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(router.state.location.search).toBe("");
    await waitFor(() =>
      expect(document.activeElement).toBe(screen.getByRole("main")),
    );
  } finally {
    transport.mockRestore();
    router.dispose();
  }
});

async function showDecision(issueDetails: Record<string, unknown>) {
  const { createMemoryRouter, RouterProvider } = await import("react-router");
  const { PatientResolutionPanel } = await import(
    "~/components/patient/attention/resolution-panel"
  );
  const details = {
    issue,
    evidence: [
      {
        documentId: "lab",
        sourceJobId: "latest",
        title: "Record",
        text: "New text",
        summary: "",
        contentType: "text/plain",
        entities: [],
        labResults: [],
        timelineEvents: [],
        documentDate: "2025-11-12",
      },
    ],
    candidates: [],
    recommendations: null,
    condition: null,
    draft: null,
    ...issueDetails,
  };
  const router = createMemoryRouter(
    [
      {
        path: "/dashboard/documents",
        element: <PatientResolutionPanel patientId="p" />,
      },
      { path: "/api/patients/p/actions", loader: () => details },
    ],
    {
      initialEntries: [
        "/dashboard/documents?attention=" +
          encodeURIComponent(details.issue.id),
      ],
    },
  );
  const view = render(<RouterProvider router={router} />);
  return () => {
    view.unmount();
    router.dispose();
  };
}

it.each([
  [0, "test"],
  [1, "changed"],
] as const)(
  "compares a stale draft without restoring dates or copied labs (%s/%s)",
  async (revision, fingerprint) => {
    const { fireEvent } = await import("@testing-library/react");
    const dispose = await showDecision({
      draft: {
        revision,
        fingerprint,
        decision: JSON.stringify({
          type: "document",
          facts: {
            documentDate: "2024-01-20",
            labResults: [{ name: "OLDCOPY", value: 40 }],
          },
        }),
      },
    });
    try {
      const input = (await screen.findByLabelText("Date")) as HTMLInputElement;
      expect(input.value).toBe("2025-11-12");
      expect(screen.getByText(/OLDCOPY/)).toBeDefined();
      const save = screen.getByRole("button", {
        name: "Confirm clinical dates",
      });
      expect(save.closest("fieldset")?.disabled).toBe(true);
      fireEvent.click(
        screen.getByRole("button", { name: "I reviewed the current evidence" }),
      );
      expect(save.closest("fieldset")?.disabled).toBe(false);
      expect(input.value).toBe("2025-11-12");
      expect((screen.getByRole("checkbox") as HTMLInputElement).checked).toBe(
        false,
      );
    } finally {
      dispose();
    }
  },
);

it("restores a date draft only at the exact original lineage", async () => {
  const dispose = await showDecision({
    draft: {
      revision: issue.revision,
      fingerprint: issue.fingerprint,
      decision: JSON.stringify({
        type: "document_date",
        date: "2025-05-10",
        appliesToUndated: true,
      }),
    },
  });
  try {
    await screen.findByDisplayValue("2025-05-10");
    expect((screen.getByRole("checkbox") as HTMLInputElement).checked).toBe(
      true,
    );
  } finally {
    dispose();
  }
});

it("selects a diagnosis by document and job even when labels match", async () => {
  const { fireEvent, waitFor } = await import("@testing-library/react");
  const { conditionCandidateMatches } = await import("~/lib/patient-actions");
  const candidates = ["first", "second"].map((id) => ({
    sourceDocumentId: id,
    sourceJobId: "job-" + id,
    label: "Same diagnosis",
  }));
  const submit = vi.fn();
  vi.spyOn(globalThis, "fetch").mockImplementation(async (_url, init) => {
    submit(JSON.parse(String(init?.body)));
    return Response.json({ success: true, state: "saved" });
  });
  const dispose = await showDecision({
    issue: {
      ...issue,
      id: "review:diagnosis",
      kind: "condition",
      reasonCode: "condition_ambiguity",
    },
    candidates,
    evidence: candidates.map((row) => ({
      documentId: row.sourceDocumentId,
      sourceJobId: row.sourceJobId,
      title: row.sourceDocumentId,
      contentType: "text/plain",
      entities: [],
      labResults: [],
      timelineEvents: [],
      text: "Text",
    })),
  });
  try {
    const selector = await screen.findByRole("combobox", {
      name: "From a record",
    });
    fireEvent.change(selector, { target: { value: "1" } });
    const source = screen.getByRole("combobox", {
      name: "Source",
    });
    if (!(source instanceof HTMLSelectElement))
      throw new Error("Expected a source selector");
    expect(source.value).toBe("second");
    expect(source.disabled).toBe(true);
    fireEvent.change(screen.getByLabelText("Reason"), {
      target: { value: "Checked" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Confirm diagnosis" }));
    await waitFor(() => expect(submit).toHaveBeenCalledOnce());
    const decision = submit.mock.calls[0]?.[0].decision;
    expect(decision).toMatchObject({
      ...candidates[1],
      entryMode: "candidate",
    });
    expect(conditionCandidateMatches(decision, candidates)).toBe(true);
    expect(
      conditionCandidateMatches(
        { ...decision, label: "Another diagnosis" },
        candidates,
      ),
    ).toBe(false);
    expect(
      conditionCandidateMatches(
        { ...decision, sourceJobId: "job-first" },
        candidates,
      ),
    ).toBe(false);
  } finally {
    dispose();
  }
});

it("submits just the edited row and requires a disposition for each unresolved observation", async () => {
  const { fireEvent, waitFor } = await import("@testing-library/react");
  const submit = vi.fn();
  vi.spyOn(globalThis, "fetch").mockImplementation(async (_url, init) => {
    submit(JSON.parse(String(init?.body)));
    return Response.json({ success: true, state: "saved" });
  });
  const dispose = await showDecision({
    issue: { ...issue, reasonCode: "unresolved_lab_results" },
    evidence: [
      {
        documentId: "lab",
        sourceJobId: "source-12",
        title: "Blood work",
        contentType: "text/plain",
        text: "Source text",
        entities: [],
        documentDate: "2025-01-01",
        timelineEvents: [],
        labResults: [
          {
            reviewId: "lab-keep",
            name: "CEA",
            type: "numeric",
            value: 99,
            unit: "ng/mL",
            abnormalFlag: true,
            observedAt: "2025-06-01",
            observedAtSource: "upload_date",
            observedAtConfidence: "low",
          },
          {
            reviewId: "lab-edit",
            name: "KRAS",
            type: "qualitative",
            value: "Pending",
            observedAt: "2025-01-01",
          },
        ],
        unresolvedLabs: [
          {
            id: "0:labResults:4",
            text: "Ambiguous source value",
            disposition: "unresolved_value",
          },
        ],
      },
    ],
  });
  try {
    await screen.findByText("Ambiguous source value");
    expect(screen.getByText(/upload_date/)).toBeDefined();
    fireEvent.change(screen.getByDisplayValue("Pending"), {
      target: { value: "Not detected" },
    });
    fireEvent.change(screen.getByLabelText("Reason"), {
      target: { value: "Compared with source" },
    });
    const save = screen.getByRole("button", { name: "Save reviewed record" });
    fireEvent.click(save);
    expect(submit).not.toHaveBeenCalled();
    const correction = screen.getAllByRole("button", {
      name: /Enter manually · Value/,
    })[0];
    if (!correction) throw new Error("missing numeric entry");
    fireEvent.click(correction);
    for (const [suffix, value] of [
      ["name", "CEA"],
      ["value", "1.234"],
      ["unit", "ng/mL"],
    ]) {
      const field = document.getElementById(`lab-2-${suffix}`);
      if (!field) throw new Error("missing entry field");
      fireEvent.change(field, { target: { value } });
    }
    fireEvent.click(save);
    await waitFor(() => expect(submit).toHaveBeenCalledOnce());
    const facts = submit.mock.calls[0]?.[0].decision.facts;
    expect(facts.labResults).toMatchObject([
      { reviewId: "lab-edit", value: "Not detected" },
      { reviewId: "correction:0:labResults:4", value: 1.234 },
    ]);
    expect(facts).toMatchObject({
      removedLabIds: [],
      sourceJobId: "source-12",
      documentDate: null,
    });
    expect(facts.timelineEvents).toBeUndefined();
  } finally {
    dispose();
  }
});
