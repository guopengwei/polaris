import { render, screen } from "@testing-library/react";
import type { ComponentType } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("~/lib/services/managed-patient-upload-link.server", () => ({
  resolveManagedPatientUploadLinkToken: vi.fn(),
}));

import { en } from "~/lib/i18n/locales/en";
import { resolveManagedPatientUploadLinkToken } from "~/lib/services/managed-patient-upload-link.server";
import PublicUploadRoute, {
  loader,
} from "~/routes/upload.managed-patient.$token";

describe("public managed patient upload route", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("loads copy in the managed patient's preferred language", async () => {
    vi.mocked(resolveManagedPatientUploadLinkToken).mockResolvedValue({
      id: "link-1",
      patient: { id: "proxy-1" },
      caregiverId: "caregiver-1",
      billingUserId: "caregiver-1",
      agreementAccepted: true,
      agreementVersion: "patient-upload-link-v1",
      agreementAcceptedAt: new Date("2026-04-30T00:00:00.000Z"),
      language: "es",
    } as never);

    const result = await loader({
      request: new Request(
        "https://polaris.test/upload/managed-patient/token-1",
      ),
      params: { token: "token-1" },
      context: { cloudflare: { env: {} } },
    } as never);

    expect((result as { data: { language: string } }).data.language).toBe("es");
  });

  it("renders agreement text before acceptance", () => {
    const TestRoute = PublicUploadRoute as unknown as ComponentType<{
      loaderData: unknown;
    }>;

    render(
      <TestRoute
        loaderData={
          {
            token: "token-1",
            language: "en",
            direction: "ltr",
            dictionary: en,
            agreementAccepted: false,
            unavailable: false,
          } as never
        }
      />,
    );

    expect(screen.getByText("Upload health records")).toBeTruthy();
    expect(screen.getByText("Upload agreement")).toBeTruthy();
    expect(screen.getByLabelText(/de-identified research/i)).toBeTruthy();
  });
});
