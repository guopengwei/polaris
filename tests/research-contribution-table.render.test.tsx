import { within } from "@testing-library/react";
import { createMemoryRouter, RouterProvider } from "react-router";
import { expect, it, vi } from "vitest";
import PatientRoute from "~/routes/dashboard/research-contribution";
import SupportRoute from "~/routes/dashboard/support.patients.$patientId/research-contribution";
import { render } from "./utils/render";

vi.mock("~/lib/auth/auth.server", () => ({ auth: {} }));
vi.mock("~/middlewares/auth-guard", () => ({ requireUser: vi.fn() }));
vi.mock("~/routes/dashboard/support.patients.$patientId/_layout", () => ({
  usePatientWorkspaceContext: () => ({
    patient: { id: "patient", name: "Example", displayName: "Example" },
  }),
}));
const snapshot = {
  patient: { name: "Example" },
  campaigns: [
    {
      id: "camp",
      title: "Synthetic research campaign",
      description: "Cohort description",
      rewardType: null,
      rewardValue: 0,
      rewardCurrency: "USD",
      purpose: null,
      requestorType: "academic",
      usageType: "research",
      termsVersion: "v1",
      offerToken: null,
      status: "active",
      organizationName: "Research team",
      createdAt: "2026-02-01",
      cohortDescription: null,
    },
  ],
  matches: [
    {
      id: "match",
      patientId: "patient",
      campaignId: "camp",
      eligibilityStatus: "matched",
      matchReason: "Synthetic eligibility match",
      matchedAt: "2026-02-02",
    },
  ],
  consents: [],
  rewards: [],
  settledCompensation: [],
  exports: [],
  paymentBatches: [],
};
it.each(["patient", "support"] as const)(
  "renders %s cohort match fields and preserves the mobile presentation",
  (persona) => {
    const router = createMemoryRouter(
      [
        {
          path: "/",
          loader: () => snapshot,
          element:
            persona === "patient" ? (
              <PatientRoute loaderData={snapshot} />
            ) : (
              <SupportRoute />
            ),
        },
      ],
      { hydrationData: { loaderData: { "0": snapshot } } },
    );
    const root = render(<RouterProvider router={router} />);
    const table = within(root.container)
      .getAllByRole("table")
      .find((node) => within(node).queryByText("Synthetic eligibility match"));
    if (!table) throw new Error("Missing cohort matches table");
    expect(within(table).getAllByRole("columnheader")).toHaveLength(3);
    expect(
      within(table).getByRole("cell", { name: "Synthetic research campaign" }),
    ).toBeTruthy();
    const mobile = Array.from(
      root.container.querySelectorAll('[data-slot="mobile-record"]'),
    ).find((node) => node.textContent?.includes("Synthetic eligibility match"));
    expect(Boolean(mobile)).toBe(persona === "patient");
  },
);
