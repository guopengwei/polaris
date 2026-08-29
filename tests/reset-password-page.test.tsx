import { render, screen } from "@testing-library/react";
import type React from "react";
import { createMemoryRouter, RouterProvider } from "react-router";
import { describe, expect, it, vi } from "vitest";

import { I18nProvider } from "~/lib/i18n/context";
import { en } from "~/lib/i18n/locales/en";
import ResetPasswordRoute from "~/routes/auth/reset-password";

const TestResetPasswordRoute =
  ResetPasswordRoute as unknown as React.ComponentType<{
    loaderData: { token: string };
  }>;

vi.mock("~/components/color-scheme-toggle", () => ({
  ColorSchemeToggle: () => <button type="button">Color scheme</button>,
}));

vi.mock("~/components/language-switcher", () => ({
  LanguageSwitcher: () => <button type="button">Page language</button>,
}));

describe("reset password page", () => {
  it("shows both password constraints before submission", async () => {
    const router = createMemoryRouter(
      [
        {
          path: "/auth/reset-password",
          Component: () => (
            <TestResetPasswordRoute loaderData={{ token: "reset-token" }} />
          ),
        },
      ],
      { initialEntries: ["/auth/reset-password?token=reset-token"] },
    );

    render(
      <I18nProvider language="en" dictionary={en}>
        <RouterProvider router={router} />
      </I18nProvider>,
    );

    expect(
      await screen.findByText(en.validation.password.minLength),
    ).toBeTruthy();
    expect(screen.getByText(en.validation.password.maxLength)).toBeTruthy();
    const inputs = [
      screen.getByLabelText(en.auth.common.newPasswordLabel),
      screen.getByLabelText(en.auth.common.confirmPasswordLabel),
    ];
    for (const input of inputs) {
      expect(input.getAttribute("aria-describedby")).toContain(
        "password-requirements",
      );
      expect(input.getAttribute("autocomplete")).toBe("new-password");
    }
  });
});
