import { render, screen } from "@testing-library/react";
import {
  createMemoryRouter,
  RouterContextProvider,
  RouterProvider,
} from "react-router";
import { expect, it, vi } from "vitest";
import { I18nProvider } from "~/lib/i18n/context";
import { en } from "~/lib/i18n/locales/en";
import { requireSupportWorkspaceUser } from "~/lib/services/support-workspace-access.server";
import AccessRoute, {
  action,
} from "~/routes/dashboard/support.patients.$patientId/access";

vi.mock("~/lib/services/support-workspace-access.server", () => ({
  requireSupportWorkspaceUser: vi.fn(async () => ({ id: "caregiver" })),
}));
it("keeps authenticated elevation requests read-only", async () => {
  const request = new Request("https://example.test/access", {
    method: "POST",
    body: new URLSearchParams({ _intent: "request-manage-access" }),
  });
  const result = await action({
    request,
    params: { patientId: "patient" },
    context: new RouterContextProvider(),
    url: new URL(request.url),
    pattern: "/access",
  });
  expect(requireSupportWorkspaceUser).toHaveBeenCalledWith(request, "patient");
  expect(result).toMatchObject({
    data: { error: "read-only" },
    init: { status: 403 },
  });
});

it.each([
  [true, "Limited management access"],
  [false, "View Only"],
])(
  "renders the capability-aware badge for document write %s",
  async (write, label) => {
    const router = createMemoryRouter([
      {
        path: "/",
        loader: () => ({
          viewer: {
            role: "caregiver_support",
            effectiveAccess: "view",
            capabilities: { "document.write": write },
            caregiverAccess: {
              confirmationState: write ? "confirmed" : "pending",
              status: "accepted",
            },
          },
          caregivers: [],
          auditEntries: [],
        }),
        Component: AccessRoute,
      },
    ]);
    render(
      <I18nProvider dictionary={en} language="en">
        <RouterProvider router={router} />
      </I18nProvider>,
    );
    expect(await screen.findByText(label as string)).toBeDefined();
  },
);
