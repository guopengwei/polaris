import { fireEvent, screen, waitFor } from "@testing-library/react";
import { createMemoryRouter, RouterProvider } from "react-router";
import { expect, it, vi } from "vitest";
import SupportPatientDocumentsRoute from "~/routes/dashboard/support.patients.$patientId/documents";
import { render } from "./utils/render";

vi.mock("~/lib/services/patient-workspace-access-request.server", () => ({
  requirePatientWorkspaceCapability: vi.fn(),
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
  const mutation = vi.fn(async ({ request, params }) => ({
    status: "success",
    code: "note-added",
    documentId: params.documentId,
    patientId: params.patientId,
    operationId: (await request.formData()).get("operationId"),
  }));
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
  fireEvent.submit(note.closest("form") as HTMLFormElement);
  await waitFor(() => expect(mutation).toHaveBeenCalledTimes(1));
  await waitFor(() => expect(preview.mock.calls.length).toBeGreaterThan(1));
  await new Promise((resolve) => setTimeout(resolve, 100));
  expect((note as HTMLTextAreaElement).value).toBe("");
  const calls = preview.mock.calls.length;
  fireEvent.change(note, { target: { value: "next annotation" } });
  await new Promise((resolve) => setTimeout(resolve, 100));
  expect(preview).toHaveBeenCalledTimes(calls);
  expect((note as HTMLTextAreaElement).value).toBe("next annotation");
  view.unmount();
  router.dispose();
});

it("withholds the first document's details while the second preview loads", async () => {
  const docs = ["One", "Two"].map((id) => ({
    id,
    title: `Record ${id}`,
    status: "ready",
    priority: "standard",
    sourceType: "upload",
    uploadedAt: "2026-10-14T00:00:00Z",
  }));
  let release!: () => void;
  const waitForSecond = new Promise<void>((resolve) => {
    release = resolve;
  });
  const router = createMemoryRouter(
    [
      {
        path: "/dashboard/support/patients/:patientId/documents",
        Component: SupportPatientDocumentsRoute,
        loader: () => ({ documents: docs, canManage: false }),
        children: [
          {
            path: ":documentId/preview",
            loader: async ({ params }) => {
              const doc = docs.find((row) => row.id === params.documentId);
              if (!doc) throw new Error("Unknown test document");
              if (doc.id === "Two") await waitForSecond;
              return {
                detail: {
                  document: doc,
                  jobs: [],
                  annotations: [],
                  insight: {
                    summary: `Clinical summary ${doc.id}`,
                    highlights: [],
                  },
                },
                canManage: false,
                canApprove: false,
              };
            },
          },
        ],
      },
    ],
    { initialEntries: ["/dashboard/support/patients/patient-1/documents"] },
  );
  const view = render(<RouterProvider router={router} />);
  try {
    fireEvent.click(await screen.findByRole("button", { name: /Record One/ }));
    expect(await screen.findByText("Clinical summary One")).toBeTruthy();
    fireEvent.keyDown(screen.getByRole("dialog"), { key: "Escape" });
    fireEvent.click(await screen.findByRole("button", { name: /Record Two/ }));
    expect(screen.queryByText("Clinical summary One")).toBeNull();
    release();
    expect(await screen.findByText("Clinical summary Two")).toBeTruthy();
  } finally {
    release();
    view.unmount();
    router.dispose();
  }
});

it("keeps unsaved edits across status changes and delayed note saves", async () => {
  const doc = {
    id: "doc-1",
    title: "First record",
    status: "ready",
    priority: "standard",
    sourceType: "upload",
    uploadedAt: "2026-10-14T00:00:00Z",
    statusVersion: 3,
  };
  let resolve!: () => void;
  const pending = new Promise<void>((done) => {
    resolve = done;
  });
  const mutation = vi.fn(async ({ request, params }) => {
    const body = await request.formData();
    if (body.get("_intent") !== "add-note")
      return { status: "success", code: "status-flagged" };
    await pending;
    return {
      status: "success",
      code: "note-added",
      operationId: body.get("operationId"),
      documentId: params.documentId,
      patientId: params.patientId,
    };
  });
  const router = createMemoryRouter(
    [
      {
        path: "/dashboard/support/patients/:patientId/documents",
        Component: SupportPatientDocumentsRoute,
        loader: () => ({ documents: [doc], canManage: true }),
        children: [
          {
            path: ":documentId/preview",
            loader: () => ({
              detail: { document: doc, annotations: [], jobs: [] },
              canManage: true,
            }),
            action: mutation,
          },
        ],
      },
    ],
    { initialEntries: ["/dashboard/support/patients/patient-1/documents"] },
  );
  const view = render(<RouterProvider router={router} />);
  try {
    fireEvent.click(
      await screen.findByRole("button", { name: /First record/ }),
    );
    const note = (await screen.findByRole("textbox")) as HTMLTextAreaElement;
    fireEvent.change(note, { target: { value: "draft" } });
    fireEvent.submit(
      document
        .querySelector("input[value=needs_follow_up]")
        ?.closest("form") as HTMLFormElement,
    );
    await waitFor(() => expect(mutation).toHaveBeenCalledOnce());
    await waitFor(() => expect(router.state.fetchers.size).toBe(0));
    expect(note.value).toBe("draft");
    fireEvent.submit(note.closest("form") as HTMLFormElement);
    await waitFor(() => expect(mutation).toHaveBeenCalledTimes(2));
    fireEvent.change(note, { target: { value: "second draft" } });
    fireEvent.change(note, { target: { value: "draft" } });
    resolve();
    await waitFor(() => expect(router.state.fetchers.size).toBe(0));
    expect(note.value).toBe("draft");
  } finally {
    resolve();
    view.unmount();
    router.dispose();
  }
});
