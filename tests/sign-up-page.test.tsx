import { render, screen, within } from "@testing-library/react";
import { createMemoryRouter, RouterProvider } from "react-router";
import { describe, expect, it, vi } from "vitest";

import { I18nProvider } from "~/lib/i18n/context";
import { ar } from "~/lib/i18n/locales/ar";
import { en } from "~/lib/i18n/locales/en";
import { mergeDictionaries } from "~/lib/i18n/merge";
import type { LanguageCode, TranslationDictionary } from "~/lib/i18n/types";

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

import SignUpRoute from "~/routes/auth/sign-up";

const arDictionary = mergeDictionaries(en, ar);

function renderSignUp(
  language: LanguageCode = "en",
  dictionary: TranslationDictionary = en,
) {
  const router = createMemoryRouter(
    [
      {
        path: "/auth/sign-up",
        Component: SignUpRoute,
      },
    ],
    { initialEntries: ["/auth/sign-up"] },
  );

  return render(
    <I18nProvider language={language} dictionary={dictionary}>
      <RouterProvider router={router} />
    </I18nProvider>,
  );
}

describe("sign-up page", () => {
  it("uses the dedicated responsive sign-up presentation", () => {
    const { container } = renderSignUp();

    expect(
      screen.getByRole("heading", { name: en.auth.signUp.title, level: 1 }),
    ).toBeTruthy();
    expect(
      container.querySelector('[data-auth-presentation="signup"]'),
    ).not.toBeNull();
    expect(
      container.querySelector(
        'img[src="/images/landing/caregiver-consultation.webp"]',
      ),
    ).not.toBeNull();
    expect(
      container
        .querySelector('img[src="/images/landing/caregiver-consultation.webp"]')
        ?.getAttribute("loading"),
    ).toBe("lazy");
  });

  it("keeps the account controls in their established order", () => {
    const { container } = renderSignUp();
    const form = container.querySelector("form");

    expect(form).not.toBeNull();

    const orderedNames = Array.from(form?.elements ?? [])
      .map((element) => (element as HTMLInputElement).name)
      .filter(Boolean);

    expect(orderedNames).toEqual([
      "role",
      "role",
      "preferredLanguage",
      "name",
      "email",
      "password",
      "agreement",
    ]);
  });

  it("presents roles as choices and language as one compact field", () => {
    renderSignUp();

    expect(screen.getAllByRole("radio")).toHaveLength(2);

    const languageSelect = screen.getByRole("combobox", {
      name: en.dashboard.settings.pages.language.title,
    });

    expect(languageSelect.getAttribute("name")).toBe("preferredLanguage");
    expect(within(languageSelect).getAllByRole("option")).toHaveLength(16);
    expect(screen.getByRole("option", { name: "English" })).toBeTruthy();
    expect(languageSelect).toBeInstanceOf(HTMLSelectElement);
    if (!(languageSelect instanceof HTMLSelectElement)) {
      throw new Error("Preferred language control should be a select element");
    }
    expect(languageSelect.value).toBe("en");

    expect(
      screen.getByRole("textbox", { name: en.auth.common.emailLabel }),
    ).toHaveProperty("dir", "ltr");
    expect(
      screen
        .getByLabelText(en.auth.common.passwordLabel)
        .getAttribute("autocomplete"),
    ).toBe("new-password");
  });

  it("retains the legal acknowledgement and existing destinations", () => {
    renderSignUp();

    expect(screen.getByRole("checkbox").getAttribute("name")).toBe("agreement");
    expect(
      screen.getByRole("button", { name: en.auth.signUp.button }),
    ).toBeTruthy();
    expect(
      screen.getByRole("link", { name: en.auth.signUp.hasAccountCta }),
    ).toHaveProperty("pathname", "/auth/sign-in");
    expect(screen.getByRole("link", { name: en.common.home })).toHaveProperty(
      "pathname",
      "/",
    );
  });

  it("renders the same compact form with RTL localized copy", () => {
    renderSignUp("ar", arDictionary);

    expect(
      screen.getByRole("heading", {
        name: arDictionary.auth.signUp.title,
        level: 1,
      }),
    ).toBeTruthy();
    expect(screen.getAllByRole("radio")).toHaveLength(2);

    const languageSelect = screen.getByRole("combobox", {
      name: arDictionary.dashboard.settings.pages.language.title,
    });

    expect(languageSelect).toBeInstanceOf(HTMLSelectElement);
    if (!(languageSelect instanceof HTMLSelectElement)) {
      throw new Error("Preferred language control should be a select element");
    }
    expect(languageSelect.value).toBe("ar");
  });
});
