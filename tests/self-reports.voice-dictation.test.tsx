import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ComponentProps } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { I18nProvider } from "~/lib/i18n/context";
import { en } from "~/lib/i18n/locales/en";

const start = vi.fn();
const stop = vi.fn();
const cancel = vi.fn();

vi.mock("~/hooks/use-voice-dictation", () => ({
  useVoiceDictation: () => ({
    status: "stopped",
    error: null,
    transcript: "Fatigue after treatment.",
    isListening: false,
    start,
    stop,
    cancel,
  }),
}));

vi.mock("~/middlewares/auth-guard", () => ({
  requireUser: vi.fn(),
}));

vi.mock("~/lib/services/patient-dashboard.server", () => ({
  createSelfReportEntry: vi.fn(),
  getPatientSelfReports: vi.fn(),
}));

vi.mock("react-router", async () => {
  const actual =
    await vi.importActual<typeof import("react-router")>("react-router");
  return {
    ...actual,
    useFetcher: () => ({
      state: "idle",
      data: undefined,
      Form: ({ children, ...props }: ComponentProps<"form">) => (
        <form {...props}>{children}</form>
      ),
    }),
    useRevalidator: () => ({ revalidate: vi.fn() }),
  };
});

import { SelfReportEntryDialog } from "~/routes/dashboard/self-reports";

describe("self-report voice dictation", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    Object.defineProperty(window, "matchMedia", {
      configurable: true,
      value: vi.fn((query: string) => ({
        matches: false,
        media: query,
        onchange: null,
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
        addListener: vi.fn(),
        removeListener: vi.fn(),
        dispatchEvent: vi.fn(),
      })),
    });
    globalThis.fetch = vi.fn(async () =>
      Response.json({
        status: "success",
        draft: {
          category: "symptom",
          symptom: "Fatigue",
          severity: "moderate",
          recordedAt: "2026-06-01",
          notes: "Fatigue after treatment.",
          safetyReminder: false,
        },
      }),
    ) as typeof fetch;
  });

  it("populates fields from a speech draft without submitting the form", async () => {
    const user = userEvent.setup();
    render(
      <I18nProvider language="en" dictionary={en}>
        <SelfReportEntryDialog voiceDictationEnabled />
      </I18nProvider>,
    );

    await user.click(screen.getByRole("button", { name: /add note/i }));
    await user.click(screen.getByRole("button", { name: /use microphone/i }));
    expect(start).not.toHaveBeenCalled();
    expect(screen.getByRole("note").textContent).toContain("Google Gemini");
    await user.click(
      screen.getByRole("button", { name: /continue with microphone/i }),
    );
    expect(start).toHaveBeenCalledOnce();
    await user.click(screen.getByRole("button", { name: /use transcript/i }));

    await waitFor(() => {
      expect(fetch).toHaveBeenCalledWith(
        "/api/self-reports/draft-from-transcript",
        expect.objectContaining({ method: "POST" }),
      );
    });
    await waitFor(() => {
      expect(screen.getByDisplayValue("Symptom")).toBeTruthy();
      expect(screen.getByDisplayValue("Fatigue")).toBeTruthy();
      expect(screen.getByDisplayValue("Fatigue after treatment.")).toBeTruthy();
    });
  });

  it("keeps the form manual-only when voice dictation is disabled", async () => {
    const user = userEvent.setup();
    render(
      <I18nProvider language="en" dictionary={en}>
        <SelfReportEntryDialog voiceDictationEnabled={false} />
      </I18nProvider>,
    );

    await user.click(screen.getByRole("button", { name: /add note/i }));

    expect(
      screen.queryByRole("button", { name: /use microphone/i }),
    ).toBeNull();
    expect(
      screen.getByLabelText(en.dashboard.selfReports.dialog.form.notesLabel),
    ).toBeTruthy();
  });

  it("does not start dictation when the privacy disclosure is declined", async () => {
    const user = userEvent.setup();
    render(
      <I18nProvider language="en" dictionary={en}>
        <SelfReportEntryDialog voiceDictationEnabled />
      </I18nProvider>,
    );

    await user.click(screen.getByRole("button", { name: /add note/i }));
    await user.click(screen.getByRole("button", { name: /use microphone/i }));
    await user.click(screen.getByRole("button", { name: /not now/i }));

    expect(start).not.toHaveBeenCalled();
    expect(screen.queryByRole("note")).toBeNull();
  });
});
