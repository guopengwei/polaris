import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import {
  type ActionFunction,
  createMemoryRouter,
  RouterProvider,
} from "react-router";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { I18nProvider } from "~/lib/i18n/context";
import { de } from "~/lib/i18n/locales/de";
import { en } from "~/lib/i18n/locales/en";
import { zh } from "~/lib/i18n/locales/zh";
import type { PatientLabResultReading } from "~/lib/services/patient-dashboard/types";
import * as patient from "~/routes/dashboard/biomarkers";
import * as managed from "~/routes/dashboard/managed-patients.$proxyPatientId/biomarkers";
import * as support from "~/routes/dashboard/support.patients.$patientId/biomarkers";

const write = vi.hoisted(() => vi.fn());
vi.mock("~/lib/services/patient-dashboard.server", () => ({
  createBiomarkerReading: write,
}));
vi.mock("~/lib/services/proxy-patient.server", () => ({
  resolveProxyContext: async () => ({ proxyPatient: { id: "managed" } }),
}));
vi.mock("~/middlewares/auth-guard", () => ({
  requireUser: async (request: Request) => ({
    user: {
      id: "patient",
      role: request.url.includes("managed") ? "caregiver_support" : "patient",
    },
  }),
}));
vi.mock("~/lib/services/audit-log.server", () => ({
  logWorkspaceView: vi.fn(),
}));
vi.mock("~/lib/services/support-workspace-features.server", () => ({
  ensureFeatureAccess: async () => ({ canManage: true }),
  withAuditLog: (_: unknown, run: () => Promise<unknown>) => run(),
}));
vi.mock("~/lib/i18n/effective-language.server", () => ({
  resolveEffectiveAiLanguage: async () => "en",
}));
vi.mock("~/lib/i18n/dictionaries.sync.server", () => ({
  getMergedDictionary: () => en,
}));
vi.mock("~/components/ui/pull-to-refresh", () => ({
  PullToRefresh: ({ children }: { children: React.ReactNode }) => children,
}));
vi.mock("~/components/ui/scroll-to-top", () => ({ ScrollToTop: () => null }));
vi.mock("~/hooks/use-mobile", () => ({ useIsMobile: () => false }));

beforeEach(() => write.mockReset());
afterEach(() => vi.unstubAllGlobals());

const cases = [
  {
    app: patient,
    id: "patient",
    path: "/patient",
    language: "en",
    dictionary: en,
  },
  {
    app: managed,
    id: "managed",
    path: "/managed/:proxyPatientId",
    language: "de",
    dictionary: de,
  },
  {
    app: support,
    id: "support",
    path: "/support/:patientId",
    language: "zh",
    dictionary: zh,
  },
] as const;
function mount(
  { app, id, path, language, dictionary }: (typeof cases)[number],
  readings: PatientLabResultReading[] = [],
) {
  const loaderData = {
    biomarkersPromise: Promise.resolve(readings),
    canManage: true,
  };
  const router = createMemoryRouter(
    [
      {
        path,
        loader: () => loaderData,
        action: app.action as ActionFunction,
        element:
          app === support ? (
            <support.default />
          ) : (
            <app.default
              {...({ loaderData } as unknown as Parameters<
                typeof patient.default
              >[0])}
            />
          ),
        id: "route",
      },
    ],
    {
      initialEntries: [path.replace(/:\w+/, id)],
      hydrationData: { loaderData: { route: loaderData } },
    },
  );
  const view = render(
    <I18nProvider language={language} dictionary={dictionary}>
      <RouterProvider router={router} />
    </I18nProvider>,
  );
  return view;
}
function open(test: (typeof cases)[number]) {
  const view = mount(test);
  const button = view.container.querySelector("[data-biomarker-trigger]");
  if (!button) throw new Error("Missing entry dialog");
  fireEvent.click(button);
}
function fill(name: string, value: string) {
  const input = document.querySelector(`input[name="${name}"]`);
  if (!input) throw new Error(`Missing ${name}`);
  fireEvent.change(input, { target: { value } });
}
it.each(cases)(
  "saves localized numeric and qualitative results via $id route",
  async (test) => {
    const copy = test.dictionary.dashboard.biomarkers.dialog.form;
    open(test);
    fill("biomarker", "CRP");
    fill("value", test.language === "de" ? "1.234,5" : "1234.5");
    fill("referenceMin", "0");
    fill("referenceMax", "15");
    fill("unit", "mg/L");
    fill("observedAt", "2026-01-08");
    fireEvent.click(screen.getByRole("button", { name: copy.saveButton }));
    await waitFor(() =>
      expect(write).toHaveBeenCalledWith(
        expect.objectContaining({
          patientId: test.id,
          biomarker: "CRP",
          resultType: "numeric",
          value: 1234.5,
          unit: "mg/L",
          referenceMin: 0,
          referenceMax: 15,
        }),
      ),
    );
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    const trigger = document.querySelector("[data-biomarker-trigger]");
    if (!trigger) throw new Error("Missing entry dialog");
    fireEvent.click(trigger);
    fill("biomarker", "KRAS");
    fill("value", "7");
    fill("unit", "mg/L");
    fireEvent.click(screen.getByRole("checkbox"));
    expect(document.querySelector('input[name="value"]')).toBeNull();
    fill("stringValue", "Not detected");
    fill("observedAt", "2026-01-08");
    fireEvent.click(screen.getByRole("button", { name: copy.saveButton }));
    await waitFor(() =>
      expect(write).toHaveBeenLastCalledWith(
        expect.objectContaining({
          patientId: test.id,
          biomarker: "KRAS",
          resultType: "qualitative",
          stringValue: "Not detected",
          unit: "",
        }),
      ),
    );
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(write).toHaveBeenCalledTimes(2);
  },
);
it("shows a form-level error and keeps the draft after an unsuccessful save", async () => {
  open(cases[0]);
  write.mockRejectedValueOnce(new Error("synthetic"));
  fill("biomarker", "CRP");
  fill("value", "5");
  fill("unit", "mg/L");
  fill("observedAt", "2026-01-08");
  fireEvent.click(
    screen.getByRole("button", {
      name: en.dashboard.biomarkers.dialog.form.saveButton,
    }),
  );
  expect((await screen.findByRole("alert")).textContent).toContain(
    en.dashboard.biomarkers.toasts.saveError,
  );
  expect(
    document.querySelector<HTMLInputElement>('input[name="value"]')?.value,
  ).toBe("5");
});

it.each(cases)(
  "keeps $id sparklines unit-specific and excludes missing, qualitative and undated values",
  async (test) => {
    const base: PatientLabResultReading = {
      id: "known",
      biomarker: "PSA",
      resultType: "numeric",
      value: 1,
      stringValue: null,
      unit: "ng/mL",
      referenceMin: 0,
      referenceMax: 4,
      isFlagged: false,
      observedAt: "2026-01-15",
      dateSource: "entry_date",
      dateConfidence: "high",
      dateLabel: "2026-01-15",
      dateDetail: null,
      documentId: null,
      category: "cancer_biomarker",
      relevanceReasons: ["oncology_relevant"],
      sourcePanel: null,
      clinicalNote: null,
    };
    const { container } = mount(test, [
      base,
      {
        ...base,
        id: "text",
        resultType: "qualitative",
        value: null,
        stringValue: "negative",
      },
      { ...base, id: "unknown", value: null },
      { ...base, id: "different", value: 1000, unit: "ng/L" },
      { ...base, id: "next", value: 2, observedAt: "2026-01-16" },
      {
        ...base,
        id: "undated",
        value: 9,
        dateSource: "upload_date",
        dateConfidence: "low",
      },
      { ...base, id: "u1", unit: "", value: 1 },
      { ...base, id: "u2", unit: "", value: 2 },
    ]);
    const count = test.id === "support" ? 1 : 2;
    await waitFor(() =>
      expect(
        container.querySelectorAll('svg[aria-label*="PSA · ng/mL"]'),
      ).toHaveLength(count),
    );
    const lines = Array.from(
      container.querySelectorAll("svg[role='img'] polyline"),
    );
    expect(lines).toHaveLength(count);
    for (const line of lines)
      expect(line.getAttribute("points")).toBe("0,100 100,0");
    expect(container.textContent).toContain("negative");
  },
);
