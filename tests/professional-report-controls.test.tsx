import {
  act,
  cleanup,
  fireEvent,
  screen,
  waitFor,
} from "@testing-library/react";
import {
  createMemoryRouter,
  data,
  RouterProvider,
  useLoaderData,
} from "react-router";
import { afterEach, expect, it, vi } from "vitest";
import { PatientEducationCard } from "~/components/explore/patient-education-card";
import { printReviewedReport } from "~/lib/pro-reports/isolated-print";
import { render } from "./utils/render";

vi.mock("~/components/reports/report-action-menu", () => ({
  ReportActionMenu: ({ onEmail }: { onEmail: () => void }) => (
    <button type="button" onClick={onEmail}>
      Compose report email
    </button>
  ),
}));

vi.mock("~/components/reports/report-email-dialog", () => ({
  ReportEmailDialog: ({
    endpoint,
    sourceRevision,
  }: {
    endpoint: string;
    sourceRevision: string;
  }) => (
    <input
      aria-label="Report destination"
      data-endpoint={endpoint}
      data-revision={sourceRevision}
    />
  ),
}));

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

function makeJob(id: string) {
  return {
    id,
    status: "completed",
    lastError: null,
    artifact: {
      id,
      pdfKey: "reports/file.pdf",
      sourceRevision: id === "old" ? "a".repeat(64) : "b".repeat(64),
      completedAt: "2026-12-01",
      snapshotId: null,
      guidelineJobId: null,
      guidelineCompletedAt: null,
      stale: false,
    },
  };
}

it("discards the compose dialog on report replacement and requires explicit reopening", async () => {
  let id = "old";
  const loader = () => ({ id });
  const router = createMemoryRouter([
    {
      path: "/",
      loader,
      Component: () => {
        const { id } = useLoaderData<typeof loader>();
        return (
          <PatientEducationCard
            job={makeJob(id)}
            result={`Reviewed report ${id}`}
          />
        );
      },
    },
  ]);
  render(<RouterProvider router={router} />);
  fireEvent.click(
    await screen.findByRole("button", { name: "Compose report email" }),
  );
  const input = screen.getByRole("textbox", { name: "Report destination" });
  expect(input.getAttribute("data-endpoint")).toContain("/old/email");
  fireEvent.change(input, { target: { value: "reviewer@example.test" } });
  id = "new";
  await act(async () => router.revalidate());
  await screen.findByText("Reviewed report new");
  expect(
    screen.queryByRole("textbox", { name: "Report destination" }),
  ).toBeNull();
  expect(screen.getByRole("alert").textContent).toContain("report changed");
  fireEvent.click(screen.getByRole("button", { name: "Compose report email" }));
  const replacement = screen.getByRole<HTMLInputElement>("textbox", {
    name: "Report destination",
  });
  expect(replacement.getAttribute("data-revision")).toBe("b".repeat(64));
  expect(replacement.getAttribute("data-endpoint")).toContain("/new/email");
  expect(replacement.value).toBe("");
  router.dispose();
});

it.each([true, false])(
  "announces a scoped payment failure with old output: %s",
  async (withOldOutput) => {
    const router = createMemoryRouter([
      {
        path: "/",
        action: async ({ request }) => {
          const form = await request.formData();
          return data(
            {
              intent: form.get("intent"),
              operationId: form.get("operationId"),
              success: false,
              error: "payment_required",
            },
            { status: 402 },
          );
        },
        Component: () => (
          <PatientEducationCard
            job={withOldOutput ? makeJob("old") : null}
            result={withOldOutput ? "Prior reviewed education" : null}
          />
        ),
      },
    ]);
    render(<RouterProvider router={router} />);
    fireEvent.click(
      await screen.findByRole("button", {
        name: withOldOutput ? /regenerate/i : /patient education/i,
      }),
    );
    await waitFor(() => {
      expect(screen.getByRole("alert").textContent).toContain(
        "available credits",
      );
    });
    expect(Boolean(screen.queryByText("Earlier output"))).toBe(withOldOutput);
    expect(Boolean(screen.queryByText("Prior reviewed education"))).toBe(
      withOldOutput,
    );
    router.dispose();
  },
);

it("prints an isolated text-only report without adjacent HIS content or HTML", () => {
  const originalAppend = document.body.appendChild.bind(document.body);
  let printedBody = "";
  vi.spyOn(document.body, "appendChild").mockImplementation((node) => {
    originalAppend(node);
    if (!(node instanceof HTMLIFrameElement)) return node;
    const frame = node;
    const frameWindow = frame.contentWindow;
    if (!frameWindow) throw new Error("print frame unavailable");
    frameWindow.print = () => {
      printedBody = frame.contentDocument?.body.innerHTML ?? "";
      frameWindow.dispatchEvent(new Event("afterprint"));
    };
    return node;
  });
  const adjacent = document.createElement("p");
  adjacent.textContent = "Adjacent private HIS content";
  originalAppend(adjacent);
  expect(
    printReviewedReport(
      { innerText: "Reviewed finding <literal>" },
      "Education",
    ),
  ).toBe(true);
  expect(printedBody).toContain("Reviewed finding &lt;literal&gt;");
  expect(printedBody).not.toContain("Adjacent private HIS content");
  expect(document.querySelector("iframe")).toBeNull();
  adjacent.remove();
});
