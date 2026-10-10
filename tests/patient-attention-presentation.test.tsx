import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { afterEach, describe, expect, it, vi } from "vitest";
import { PatientActionList } from "~/components/patient/attention/action-list";
import { en } from "~/lib/i18n/locales/en";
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

it.each(["resuming", "saved_pending"])(
  "closes date confirmation after %s without overwriting clinical facts",
  async (state) => {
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
    name: "Confirm clinical dates: Lab.jpg",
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
        element: <PatientResolutionPanel patientId="patient" />,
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
    await userEvent.type(
      await screen.findByRole("combobox", { name: "Confirm diagnosis" }),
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
        screen.getByRole("combobox", {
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
  } finally {
    transport.mockRestore();
    router.dispose();
  }
});
