import { act, render, screen } from "@testing-library/react";
import {
  createMemoryRouter,
  RouterProvider,
  useLoaderData,
} from "react-router";
import { afterEach, expect, it, vi } from "vitest";
import { WorkspaceAttention } from "~/components/patient/attention/workspace-attention";
import { en } from "~/lib/i18n/locales/en";
import type { PatientActions } from "~/lib/patient-actions";

vi.mock("~/lib/i18n/context", () => ({
  useTranslations: () => en,
  useI18n: () => ({ language: "en", direction: "ltr" }),
}));

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

const workspacePath = "/dashboard/managed-patients/patient/assistant";
const actions: PatientActions = {
  patientId: "patient",
  issues: [
    {
      id: "document:lab",
      kind: "document",
      reasonCode: "missing_clinical_dates",
      sourceDocumentTitle: "Blood test.jpg",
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
    },
  ],
  counts: { input: 1, service: 0, resolved: 0, total: 1 },
  signature: "test",
};

function Workspace() {
  return (
    <WorkspaceAttention
      actions={useLoaderData<PatientActions>()}
      basePath="/dashboard/managed-patients/patient"
    />
  );
}

async function renderWorkspace(poll: () => Promise<Response>) {
  vi.useFakeTimers({ shouldAdvanceTime: true });
  const transport = vi.spyOn(globalThis, "fetch").mockImplementation(poll);
  const workspaceLoader = vi.fn(() => actions);
  const router = createMemoryRouter(
    [
      {
        path: workspacePath,
        loader: workspaceLoader,
        element: <Workspace />,
        errorElement: <p>Oops! Something went wrong</p>,
      },
      {
        // A router fetcher would reach the network through this route; its
        // transport errors then replace the workspace with the error boundary.
        path: "/api/patients/patient/actions",
        loader: ({ request }) => fetch(request.url),
      },
    ],
    { initialEntries: [workspacePath] },
  );
  const { unmount } = render(<RouterProvider router={router} />);
  expect(await screen.findByText(/Needs attention \(1\)/)).toBeDefined();
  return { transport, workspaceLoader, unmount };
}

const nextPoll = () => act(() => vi.advanceTimersByTimeAsync(15_000));

it("keeps the patient workspace when an attention poll loses its connection", async () => {
  const { transport } = await renderWorkspace(async () => {
    // What the browser reports as net::ERR_CONNECTION_CLOSED.
    throw new TypeError("Failed to fetch");
  });

  await nextPoll();
  await nextPoll();

  expect(transport).toHaveBeenCalledTimes(2);
  expect(screen.queryByText("Oops! Something went wrong")).toBeNull();
  expect(screen.getByText(/Needs attention \(1\)/)).toBeDefined();
});

it("refreshes the workspace when the attention signature changes", async () => {
  const { workspaceLoader } = await renderWorkspace(async () =>
    Response.json({ ...actions, signature: "changed" }),
  );

  await nextPoll();
  await nextPoll();

  expect(workspaceLoader).toHaveBeenCalledTimes(2);
});

it("returns an expired session to sign-in with the workspace path", async () => {
  const assign = vi.fn();
  const originalLocation = window.location;
  Object.defineProperty(window, "location", {
    configurable: true,
    value: { ...originalLocation, assign },
  });
  const signIn = `${originalLocation.origin}/auth/sign-in?redirectTo=${encodeURIComponent(workspacePath)}`;
  try {
    const { transport } = await renderWorkspace(async () => {
      const page = new Response("<html></html>", {
        headers: { "Content-Type": "text/html" },
      });
      Object.defineProperties(page, {
        redirected: { value: true },
        url: { value: signIn },
      });
      return page;
    });

    await nextPoll();

    expect(String(transport.mock.calls[0]?.[0])).toContain(
      `returnTo=${encodeURIComponent(workspacePath)}`,
    );
    expect(assign).toHaveBeenCalledWith(signIn);
  } finally {
    Object.defineProperty(window, "location", {
      configurable: true,
      value: originalLocation,
    });
  }
});

it("does not poll while the workspace tab is hidden", async () => {
  const hidden = vi.spyOn(document, "hidden", "get").mockReturnValue(true);
  const { transport } = await renderWorkspace(async () =>
    Response.json(actions),
  );

  await nextPoll();
  expect(transport).not.toHaveBeenCalled();

  hidden.mockReturnValue(false);
  document.dispatchEvent(new Event("visibilitychange"));
  await nextPoll();
  expect(transport).toHaveBeenCalledTimes(1);
});

it("discards a late signature response after the workspace unmounts", async () => {
  let finish!: (response: Response) => void;
  const { workspaceLoader, transport, unmount } = await renderWorkspace(
    () =>
      new Promise<Response>((resolve) => {
        finish = resolve;
      }),
  );
  await nextPoll();
  await nextPoll();
  expect(transport).toHaveBeenCalledTimes(1);
  unmount();
  expect(transport.mock.calls[0]?.[1]?.signal?.aborted).toBe(true);
  await act(async () =>
    finish(Response.json({ ...actions, signature: "stale" })),
  );
  expect(workspaceLoader).toHaveBeenCalledTimes(1);
});
