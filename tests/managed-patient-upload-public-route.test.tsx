import { act, fireEvent, render, screen } from "@testing-library/react";
import type { ComponentType } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("~/lib/services/managed-patient-upload-link.server", () => ({
  resolveManagedPatientUploadLinkToken: vi.fn(),
}));

import { en } from "~/lib/i18n/locales/en";
import { serializeLanguage } from "~/lib/i18n/server";
import { resolveManagedPatientUploadLinkToken } from "~/lib/services/managed-patient-upload-link.server";
import PublicUploadRoute, {
  loader,
} from "~/routes/upload.managed-patient.$token";

describe("public managed patient upload route", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("loads copy in the visitor's browser language", async () => {
    vi.mocked(resolveManagedPatientUploadLinkToken).mockResolvedValue({
      id: "link-1",
      patient: { id: "proxy-1" },
      caregiverId: "caregiver-1",
      caregiverName: "Dr. Evelyn Carter",
      billingUserId: "caregiver-1",
      expiresAt: new Date("2026-05-01T00:00:00.000Z"),
      remainingUses: 1,
      remainingBytes: 20 * 1024 * 1024,
      language: "es",
    } as never);

    const result = await loader({
      request: new Request(
        "https://polaris.test/upload/managed-patient/token-1",
        {
          headers: { "accept-language": "fr-FR,fr;q=0.9,es;q=0.8" },
        },
      ),
      params: { token: "token-1" },
      context: { cloudflare: { env: {} } },
    } as never);

    const loaderData = (
      result as {
        data: {
          language: string;
          direction: string;
          caregiverName: string;
          dictionary: { publicUpload: { title: string } };
        };
      }
    ).data;

    expect(loaderData.language).toBe("fr");
    expect(loaderData.direction).toBe("ltr");
    expect(loaderData.dictionary.publicUpload.title).toBe(
      "Téléverser des dossiers médicaux",
    );
    expect(loaderData.caregiverName).toBe("Dr. Evelyn Carter");
    expect(
      (loaderData as typeof loaderData & { agreementAccepted: boolean })
        .agreementAccepted,
    ).toBe(false);
  });

  it("falls back to the managed patient's language when the browser language is unsupported", async () => {
    vi.mocked(resolveManagedPatientUploadLinkToken).mockResolvedValue({
      id: "link-1",
      patient: { id: "proxy-1" },
      caregiverId: "caregiver-1",
      caregiverName: "Dr. Evelyn Carter",
      billingUserId: "caregiver-1",
      expiresAt: new Date("2026-05-01T00:00:00.000Z"),
      remainingUses: 1,
      remainingBytes: 20 * 1024 * 1024,
      language: "es",
    } as never);

    const result = await loader({
      request: new Request(
        "https://polaris.test/upload/managed-patient/token-1",
        {
          headers: { "accept-language": "xx-YY,xx;q=0.9" },
        },
      ),
      params: { token: "token-1" },
      context: { cloudflare: { env: {} } },
    } as never);

    expect((result as { data: { language: string } }).data.language).toBe("es");
    expect(
      (result as { data: { caregiverName: string } }).data.caregiverName,
    ).toBe("Dr. Evelyn Carter");
  });

  it("uses the browser language instead of the Polaris language cookie", async () => {
    vi.mocked(resolveManagedPatientUploadLinkToken).mockResolvedValue({
      id: "link-1",
      patient: { id: "proxy-1" },
      caregiverId: "caregiver-1",
      caregiverName: "Dr. Evelyn Carter",
      billingUserId: "caregiver-1",
      expiresAt: new Date("2026-05-01T00:00:00.000Z"),
      remainingUses: 1,
      remainingBytes: 20 * 1024 * 1024,
      language: "es",
    } as never);
    const cookie = (await serializeLanguage("en")).split(";")[0] ?? "";

    const result = await loader({
      request: new Request(
        "https://polaris.test/upload/managed-patient/token-1",
        {
          headers: {
            "accept-language": "fr-FR,fr;q=0.9",
            cookie,
          },
        },
      ),
      params: { token: "token-1" },
      context: { cloudflare: { env: {} } },
    } as never);

    expect((result as { data: { language: string } }).data.language).toBe("fr");
  });

  it("uses the browser language for unavailable links", async () => {
    vi.mocked(resolveManagedPatientUploadLinkToken).mockResolvedValue(null);

    const result = await loader({
      request: new Request(
        "https://polaris.test/upload/managed-patient/bad-token",
        {
          headers: { "accept-language": "ar-SA,ar;q=0.9,en;q=0.8" },
        },
      ),
      params: { token: "bad-token" },
      context: { cloudflare: { env: {} } },
    } as never);

    const loaderData = (
      result as {
        data: {
          language: string;
          direction: string;
          dictionary: { publicUpload: { unavailable: { title: string } } };
        };
      }
    ).data;

    expect(loaderData.language).toBe("ar");
    expect(loaderData.direction).toBe("rtl");
    expect(loaderData.dictionary.publicUpload.unavailable.title).toBe(
      "رابط التحميل هذا غير متاح",
    );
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
            caregiverName: "Dr. Evelyn Carter",
            agreementAccepted: false,
            unavailable: false,
          } as never
        }
      />,
    );

    expect(screen.getByText("Upload health records")).toBeTruthy();
    expect(
      screen.getByText(
        "Dr. Evelyn Carter invited you to upload records to your Polaris care workspace. This secure link expires within 24 hours and allows one submission.",
      ),
    ).toBeTruthy();
    expect(screen.getByText("Upload agreement")).toBeTruthy();
    expect(screen.getByLabelText(/does not authorize research/i)).toBeTruthy();
  });
});

it("keeps agreement and accepted receipts scoped to the token during navigation", () => {
  const TestRoute = PublicUploadRoute as unknown as ComponentType<{
    loaderData: unknown;
  }>;
  const view = (token: string) => (
    <TestRoute
      loaderData={{
        token,
        language: "en",
        direction: "ltr",
        dictionary: en,
        caregiverName: "Caregiver",
        agreementAccepted: false,
        unavailable: false,
      }}
    />
  );
  const send = vi
    .spyOn(XMLHttpRequest.prototype, "send")
    .mockImplementation(() => {});
  try {
    const root = render(view("token-A"));
    fireEvent.click(screen.getByRole("checkbox"));
    const input = root.container.querySelector('input[type="file"]');
    if (!input) throw new Error("Expected upload file selector");
    fireEvent.change(input, {
      target: {
        files: [
          new File(["example"], "A-private.pdf", { type: "application/pdf" }),
        ],
      },
    });
    expect(send).toHaveBeenCalledOnce();
    const request = send.mock.contexts[0];
    if (!(request instanceof XMLHttpRequest))
      throw new Error("Expected accepted request");
    root.rerender(view("token-B"));
    expect(screen.getByRole("checkbox").getAttribute("aria-checked")).toBe(
      "false",
    );
    Object.defineProperties(request, {
      status: { value: 201 },
      responseText: {
        value: '{"status":"success","submissionReference":"receipt-A"}',
      },
    });
    act(() => request.dispatchEvent(new Event("load")));
    expect(screen.queryByText("receipt-A")).toBeNull();
    expect(screen.queryByText("A-private.pdf")).toBeNull();
    expect(screen.getByRole("checkbox").getAttribute("aria-checked")).toBe(
      "false",
    );
  } finally {
    send.mockRestore();
  }
});
