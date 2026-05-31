import { render, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { isRouteErrorResponse, useRouteError } from "react-router";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { GeneralErrorBoundary } from "~/components/error-boundary";
import { I18nProvider } from "~/lib/i18n/context";
import { en } from "~/lib/i18n/locales/en";

const mockedUseRouteError = vi.mocked(useRouteError);
const mockedIsRouteErrorResponse = vi.mocked(isRouteErrorResponse);

vi.mock("react-router", () => ({
  isRouteErrorResponse: vi.fn(),
  Link: ({ children, to, ...props }: { children: ReactNode; to: string }) => (
    <a href={to} {...props}>
      {children}
    </a>
  ),
  useRouteError: vi.fn(),
}));

function renderBoundary() {
  return render(
    <I18nProvider language="en" dictionary={en}>
      <GeneralErrorBoundary />
    </I18nProvider>,
  );
}

describe("GeneralErrorBoundary", () => {
  beforeEach(() => {
    mockedUseRouteError.mockReset();
    mockedIsRouteErrorResponse.mockReset();
  });

  it("shows a sign-in action for unauthorized route responses", () => {
    const error = {
      status: 401,
      statusText: "Unauthorized",
      data: {
        errorCode: "unauthorized",
        error: "Unauthorized",
      },
    };
    mockedUseRouteError.mockReturnValue(error);
    mockedIsRouteErrorResponse.mockReturnValue(true);

    renderBoundary();

    expect(screen.getByRole("heading", { name: /unauthorized/i })).toBeTruthy();
    expect(screen.getAllByText("Unauthorized").length).toBeGreaterThan(0);
    expect(
      screen.getByRole("link", { name: /sign in/i }).getAttribute("href"),
    ).toBe("/auth/sign-in");
  });
});
