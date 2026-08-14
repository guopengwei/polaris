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

vi.mock("~/components/legal/legal-modal", () => ({
  LegalModal: () => null,
}));

vi.mock("~/hooks/use-is-pending", () => ({
  useIsPending: () => false,
}));

vi.mock("~/lib/auth/auth.server", () => ({
  serverAuth: { api: {} },
}));

vi.mock("~/lib/database/db.server", () => ({
  db: {},
}));

vi.mock("~/lib/i18n/server", () => ({
  resolveRequestLanguage: vi.fn(),
  serializeLanguage: vi.fn(),
}));

import CompleteProfileRoute from "~/routes/auth/complete-profile";

describe("complete-profile page", () => {
  it("reuses a stored signup language without asking for it again", () => {
    const loaderData = {
      user: {
        name: "Example Patient",
        email: "patient@example.com",
      },
      defaultRole: "patient" as const,
      preferredLanguage: "ar" as const,
    };
    const router = createMemoryRouter(
      [
        {
          path: "/auth/complete-profile",
          element: <CompleteProfileRoute loaderData={loaderData} />,
        },
      ],
      { initialEntries: ["/auth/complete-profile"] },
    );

    const { container } = render(
      <I18nProvider language="en" dictionary={en}>
        <RouterProvider router={router} />
      </I18nProvider>,
    );

    expect(screen.getAllByRole("radio")).toHaveLength(2);
    const languageInput = container.querySelector<HTMLInputElement>(
      'input[type="hidden"][name="preferredLanguage"]',
    );
    expect(languageInput).not.toBeNull();
    expect(languageInput?.value).toBe("ar");
  });
});
