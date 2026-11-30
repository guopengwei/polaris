import { render, screen } from "@testing-library/react";
import { createMemoryRouter, RouterProvider } from "react-router";
import { expect, it, vi } from "vitest";
import { I18nProvider } from "~/lib/i18n/context";
import { en } from "~/lib/i18n/locales/en";
import ProxyPage from "~/routes/dashboard/managed-patients.$proxyPatientId/second-opinion";
import PatientPage from "~/routes/dashboard/second-opinion";
import SupportPage from "~/routes/dashboard/support.patients.$patientId/second-opinion";

vi.mock("~/lib/auth/auth.server", () => ({ auth: {} }));
vi.mock("~/middlewares/auth-guard", () => ({ requireUser: vi.fn() }));

const patient = {
  reports: [],
  jobs: [],
  selectedGuidelineId: "guideline-1",
  patient: { name: "Patient" },
  latestSnapshotHash: "hash",
  latestSnapshotDataHash: "data",
  snapshotMetaByHash: {},
  analysisReportV2Enabled: false,
  hasLanguageMismatchData: true,
};
function mount(Component: typeof PatientPage, data: object) {
  const router = createMemoryRouter(
    [
      {
        path: "/",
        loader: () => data,
        element: (
          <I18nProvider language="en" dictionary={en}>
            <Component />
          </I18nProvider>
        ),
      },
    ],
    { hydrationData: { loaderData: { "0": data } } },
  );
  return render(<RouterProvider router={router} />);
}
it.each([
  ["patient", PatientPage, patient, "/dashboard/guidelines", false],
  [
    "proxy",
    ProxyPage,
    { ...patient, proxyPatientId: "proxy-1" },
    "/dashboard/managed-patients/proxy-1/guidelines",
    true,
  ],
] as const)(
  "uses the %s adapter's generation capability and guideline destination",
  (_, Page, data, href, canGenerate) => {
    mount(Page, data);
    expect(
      screen
        .getByRole("link", {
          name: en.dashboard.secondOpinionPage.languageMismatch
            .regenerateButton,
        })
        .getAttribute("href"),
    ).toBe(href);
    expect(
      Boolean(screen.queryByRole("button", { name: "Request Second Opinion" })),
    ).toBe(canGenerate);
  },
);
it.each([true, false])(
  "preserves support's separate optional question and access level (%s)",
  (canManage) => {
    mount(SupportPage, {
      ...patient,
      patientId: "support-patient",
      canManage,
      patientAiLanguage: "en",
      supportAiLanguage: "en",
      signature: "fixture",
    });
    expect((screen.getByRole("textbox") as HTMLTextAreaElement).disabled).toBe(
      !canManage,
    );
  },
);
