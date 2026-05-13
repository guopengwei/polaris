import { render, screen } from "@testing-library/react";
import type { ComponentProps } from "react";
import { describe, expect, it, vi } from "vitest";
import { CreateProxyPatientDialog } from "~/components/caregiver/proxy/create-proxy-patient-dialog";
import { I18nProvider } from "~/lib/i18n/context";
import { en } from "~/lib/i18n/locales/en";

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

vi.mock("~/components/ui/responsive-dialog", () => ({
  ResponsiveDialog: ({ children }: { children: React.ReactNode }) => (
    <div>{children}</div>
  ),
  ResponsiveDialogContent: ({ children }: { children: React.ReactNode }) => (
    <div>{children}</div>
  ),
  ResponsiveDialogDescription: ({
    children,
  }: {
    children: React.ReactNode;
  }) => <p>{children}</p>,
  ResponsiveDialogHeader: ({ children }: { children: React.ReactNode }) => (
    <div>{children}</div>
  ),
  ResponsiveDialogTitle: ({ children }: { children: React.ReactNode }) => (
    <h2>{children}</h2>
  ),
  ResponsiveDialogTrigger: ({ children }: { children: React.ReactNode }) => (
    <div>{children}</div>
  ),
}));

describe("CreateProxyPatientDialog", () => {
  it("does not show the max-patient error before the server returns it", () => {
    render(
      <I18nProvider language="en" dictionary={en}>
        <CreateProxyPatientDialog />
      </I18nProvider>,
    );

    expect(
      screen.queryByText("You've reached the maximum of 20 proxy patients."),
    ).toBeNull();
  });
});
