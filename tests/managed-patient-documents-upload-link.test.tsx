import { render, screen } from "@testing-library/react";
import type { ComponentProps } from "react";
import { describe, expect, it, vi } from "vitest";
import { PatientUploadLinkCard } from "~/components/caregiver/proxy/patient-upload-link-card";

vi.mock("react-router", async (importOriginal) => {
  const actual = await importOriginal<typeof import("react-router")>();
  return {
    ...actual,
    useFetcher: () => ({
      Form: (props: ComponentProps<"form">) => <form {...props} />,
      state: "idle",
      data: null,
    }),
  };
});

vi.mock("~/lib/i18n/context", () => ({
  useTranslations: () => ({
    dashboard: {
      caregiver: {
        uploadLinks: {
          title: "Patient upload link",
          description: "Share a reusable link.",
          createButton: "Create upload link",
          creating: "Creating…",
          activeBadge: "Active",
          revokedBadge: "Revoked",
          copyButton: "Copy link",
          revokeButton: "Revoke link",
          revoking: "Revoking…",
          empty: "No upload link has been created.",
          activeDescription: "Anyone with this URL can upload.",
          revokedDescription: "This link was revoked.",
          agreementAcceptedTemplate: "Agreement accepted {date}",
          lastUsedTemplate: "Last used {date}",
          neverUsed: "Not used yet",
          toasts: {
            created: "Ready",
            revoked: "Revoked",
            copied: "Copied",
            copyFailed: "Copy failed",
            failed: "Failed",
          },
        },
      },
    },
  }),
}));

describe("PatientUploadLinkCard", () => {
  it("renders create state when no link exists", () => {
    render(
      <PatientUploadLinkCard
        proxyPatientId="proxy-1"
        link={null}
        onChanged={() => undefined}
      />,
    );

    expect(screen.getByText("Patient upload link")).toBeTruthy();
    expect(
      screen.getByRole("button", { name: "Create upload link" }),
    ).toBeTruthy();
  });

  it("renders active copy and revoke controls", () => {
    render(
      <PatientUploadLinkCard
        proxyPatientId="proxy-1"
        link={{
          id: "link-1",
          patientId: "proxy-1",
          status: "active",
          url: "https://polaris.test/upload/managed-patient/token-1",
          tokenHint: "token-1",
          agreementAcceptedAt: null,
          lastUsedAt: null,
          revokedAt: null,
          createdAt: new Date("2026-04-30T00:00:00.000Z"),
        }}
        onChanged={() => undefined}
      />,
    );

    expect(screen.getByText("Active")).toBeTruthy();
    expect(screen.getByDisplayValue(/upload\/managed-patient/)).toBeTruthy();
    expect(screen.getByRole("button", { name: "Copy link" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Revoke link" })).toBeTruthy();
  });
});
