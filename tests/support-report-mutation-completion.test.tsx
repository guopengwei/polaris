import { render } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { toast } from "sonner";
import { beforeEach, expect, it, vi } from "vitest";
import { I18nProvider } from "~/lib/i18n/context";
import { en } from "~/lib/i18n/locales/en";
import DeepSearch from "~/routes/dashboard/support.patients.$patientId/deep-search";
import SecondOpinion from "~/routes/dashboard/support.patients.$patientId/second-opinion";

const state = vi.hoisted(() => ({
  patientId: "A",
  data: new Map<string, unknown>(),
  revalidate: vi.fn(),
}));
vi.mock("~/lib/auth/auth.server", () => ({ auth: {} }));
vi.mock("~/middlewares/auth-guard", () => ({ requireUser: vi.fn() }));

vi.mock("sonner", () => ({
  toast: { success: vi.fn(), info: vi.fn(), error: vi.fn() },
}));
vi.mock("react-router", async (load) => ({
  ...(await load<typeof import("react-router")>()),
  useFetcher: (options?: { key: string }) => ({
    state: "idle",
    data: state.data.get(options?.key ?? ""),
    submit: vi.fn(),
  }),
  useRevalidator: () => ({ state: "idle", revalidate: state.revalidate }),
  useLoaderData: () => ({
    patientId: state.patientId,
    reports: [],
    jobs: [],
    canManage: false,
    selectedGuidelineId: null,
    patientAiLanguage: "en",
    supportAiLanguage: "en",
    signature: "fixture",
  }),
}));
beforeEach(() => {
  state.patientId = "A";
  state.data.clear();
  vi.clearAllMocks();
});
it.each([
  ["deep-search", DeepSearch],
  ["second-opinion", SecondOpinion],
] as const)(
  "consumes each %s completion once across rerenders and patient changes",
  (name, Component) => {
    const view = () => (
      <MemoryRouter>
        <I18nProvider dictionary={en} language="en">
          <Component />
        </I18nProvider>
      </MemoryRouter>
    );
    const root = render(view());
    state.data.set("support-" + name + "-A", { success: true });
    root.rerender(view());
    root.rerender(view());
    expect(toast.success).toHaveBeenCalledTimes(1);
    expect(state.revalidate).toHaveBeenCalledTimes(1);
    state.data.set("support-" + name + "-A", {
      success: false,
      message: "failed",
    });
    root.rerender(view());
    expect(toast.error).toHaveBeenCalledTimes(1);
    state.patientId = "B";
    root.rerender(view());
    expect(toast.error).toHaveBeenCalledTimes(1);
    state.data.set("support-" + name + "-B", { success: true });
    root.rerender(view());
    expect(toast.success).toHaveBeenCalledTimes(2);
    state.patientId = "A";
    root.rerender(view());
    expect(toast.error).toHaveBeenCalledTimes(1);
  },
);
