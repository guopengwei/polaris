import { render, screen } from "@testing-library/react";
import { createMemoryRouter, RouterProvider } from "react-router";
import { describe, expect, it, vi } from "vitest";

import { I18nProvider } from "~/lib/i18n/context";
import { en } from "~/lib/i18n/locales/en";

vi.mock("~/components/color-scheme-toggle", () => ({
  ColorSchemeToggle: () => <button type="button">Color scheme</button>,
}));

vi.mock("~/components/language-switcher", () => ({
  LanguageSwitcher: () => <button type="button">Page language</button>,
}));

vi.mock("~/lib/auth/auth.client", () => ({
  authClient: {},
}));

vi.mock("~/lib/auth/auth.server", () => ({
  serverAuth: {},
}));

vi.mock("~/lib/env.server", () => ({
  env: {},
}));

import SignInRoute from "~/routes/auth/sign-in";

function renderSignIn(initialEntry = "/auth/sign-in") {
  const router = createMemoryRouter(
    [
      {
        path: "/auth/sign-in",
        Component: SignInRoute,
      },
    ],
    { initialEntries: [initialEntry] },
  );

  return render(
    <I18nProvider language="en" dictionary={en}>
      <RouterProvider router={router} />
    </I18nProvider>,
  );
}

describe("sign-in page", () => {
  it("uses the dedicated responsive sign-in presentation", () => {
    const { container } = renderSignIn();

    expect(
      screen.getByRole("heading", { name: en.auth.signIn.title, level: 1 }),
    ).toBeTruthy();
    expect(
      container.querySelector('[data-auth-presentation="signin"]'),
    ).not.toBeNull();
    expect(
      container.querySelector('img[src="/images/auth/sign-in-workspace.webp"]'),
    ).not.toBeNull();
  });

  it("preserves the sign-in controls and account destinations", () => {
    const { container } = renderSignIn();
    const form = container.querySelector("form");

    expect(form).not.toBeNull();
    expect(
      Array.from(form?.elements ?? [])
        .map((element) => (element as HTMLInputElement).name)
        .filter(Boolean),
    ).toEqual(["email", "password", "provider", "redirectTo"]);

    expect(
      screen.getByRole("textbox", { name: en.auth.common.emailLabel }),
    ).toHaveProperty("dir", "ltr");
    expect(screen.getByLabelText(en.auth.common.passwordLabel)).toHaveProperty(
      "autocomplete",
      "current-password",
    );
    expect(
      screen.getByRole("link", { name: en.auth.common.forgotPasswordLink }),
    ).toHaveProperty("pathname", "/auth/forget-password");
    expect(
      screen.getByRole("link", { name: en.auth.signIn.noAccountCta }),
    ).toHaveProperty("pathname", "/auth/sign-up");
  });

  it("shows the existing security message when reauthentication is required", () => {
    renderSignIn("/auth/sign-in?reason=reauth");

    expect(screen.getByRole("status").textContent).toBe(
      en.auth.common.sessionExpired,
    );
  });
});
