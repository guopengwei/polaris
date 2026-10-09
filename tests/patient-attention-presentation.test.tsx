import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { describe, expect, it, vi } from "vitest";
import { PatientActionList } from "~/components/patient/attention/action-list";
import { en } from "~/lib/i18n/locales/en";
import type { PatientAction, PatientActions } from "~/lib/patient-actions";

vi.mock("~/lib/i18n/context", () => ({
  useTranslations: () => en,
  useI18n: () => ({ language: "en", direction: "ltr" }),
}));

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

it("puts the date before extracted text, explains whole-record confirmation, and saves explicit input", async () => {
  const { createMemoryRouter, RouterProvider, Link } = await import(
    "react-router"
  );
  const { PatientResolutionPanel } = await import(
    "~/components/patient/attention/resolution-panel"
  );
  const { default: userEvent } = await import("@testing-library/user-event");
  const { fireEvent, waitFor } = await import("@testing-library/react");
  const submit = vi.fn();
  const details = {
    issue,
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
              to="?attention=document%3Alab"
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
          return { success: true, state: "saved" };
        },
      },
    ],
    { initialEntries: ["/dashboard/documents"] },
  );
  render(<RouterProvider router={router} />);
  const opener = screen.getByRole("link", { name: "Open review" });
  await userEvent.click(opener);
  const date = await screen.findByLabelText("Date");
  const text = screen.getByLabelText("Extracted text");
  expect(
    date.compareDocumentPosition(text) & Node.DOCUMENT_POSITION_FOLLOWING,
  ).toBeTruthy();
  expect(
    screen.getAllByText(/Saving confirms the whole record/).length,
  ).toBeGreaterThan(0);
  expect(
    screen.queryByRole("heading", { name: "Affected analyses" }),
  ).toBeNull();
  expect((date as HTMLInputElement).value).toBe("");
  fireEvent.change(date, { target: { value: "2025-09-16" } });
  await userEvent.type(
    screen.getByLabelText("Reason"),
    "Checked the original report",
  );
  await userEvent.click(
    screen.getByRole("button", { name: "Save reviewed record" }),
  );
  await waitFor(() => expect(submit).toHaveBeenCalledOnce());
  expect(submit.mock.calls[0]?.[0].decision).toMatchObject({
    type: "document",
    markdown: "Source text",
    facts: { documentDate: "2025-09-16" },
  });
  expect(submit.mock.calls[0]?.[0].decision.facts).not.toHaveProperty(
    "labResults",
  );
  await userEvent.click(screen.getByRole("button", { name: "Close" }));
  await waitFor(() => expect(document.activeElement).toBe(opener));
  router.dispose();
});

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
    name: "Confirm clinical dates: Lab.jpg",
  });
  expect(link.getAttribute("href")).toBe(
    "/dashboard/managed-patients/p/documents?status=manual_review&attention=document%3Adoc",
  );
  await userEvent.click(link);
  document.removeEventListener("click", parentClick);
  expect(parentClick).not.toHaveBeenCalled();
});
