import { fireEvent, screen, waitFor } from "@testing-library/react";
import { createMemoryRouter, RouterProvider } from "react-router";
import { expect, it, vi } from "vitest";
import SupportPatientDocumentsRoute from "~/routes/dashboard/support.patients.$patientId/documents";
import { render } from "./utils/render";

vi.mock("~/lib/services/support-workspace-features.server", () => ({
  ensureFeatureAccess: vi.fn(),
}));

it("refreshes once after one successful note", async () => {
  const doc = {
    id: "doc-1",
    title: "One test record",
    documentType: "PDF",
    uploadedAt: "2026-10-14T00:00:00Z",
    status: "ready",
    priority: "standard",
    sourceType: "upload",
  };
  const preview = vi.fn().mockResolvedValue({
    detail: { document: doc, annotations: [], insight: null, jobs: [] },
    canManage: true,
  });
  const mutation = vi
    .fn()
    .mockResolvedValue({ status: "success", code: "note-added" });
  const router = createMemoryRouter(
    [
      {
        path: "/dashboard/support/patients/:patientId/documents",
        Component: SupportPatientDocumentsRoute,
        loader: () => ({ documents: [doc], canManage: true }),
        children: [
          { path: ":documentId/preview", loader: preview, action: mutation },
        ],
      },
    ],
    { initialEntries: ["/dashboard/support/patients/patient-1/documents"] },
  );
  const view = render(<RouterProvider router={router} />);
  fireEvent.click(
    await screen.findByRole("button", { name: /One test record/ }),
  );
  await waitFor(() => expect(preview).toHaveBeenCalledTimes(1));
  const note = await screen.findByRole("textbox");
  fireEvent.change(note, { target: { value: "test annotation" } });
  fireEvent.submit(note.closest("form")!);
  await waitFor(() => expect(mutation).toHaveBeenCalledTimes(1));
  await waitFor(() => expect(preview.mock.calls.length).toBeGreaterThan(1));
  await new Promise((resolve) => setTimeout(resolve, 100));
  const calls = preview.mock.calls.length;
  fireEvent.change(note, { target: { value: "next annotation" } });
  await new Promise((resolve) => setTimeout(resolve, 100));
  expect(preview).toHaveBeenCalledTimes(calls);
  expect((note as HTMLTextAreaElement).value).toBe("next annotation");
  view.unmount();
  router.dispose();
});
