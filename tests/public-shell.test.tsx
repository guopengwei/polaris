import { render, within } from "@testing-library/react";
import type React from "react";
import { MemoryRouter } from "react-router";
import { describe, expect, it, vi } from "vitest";

import { PublicShell } from "~/components/public-shell";
import { StaticPageLayout } from "~/components/static-page-layout";
import { I18nProvider } from "~/lib/i18n/context";
import { en } from "~/lib/i18n/locales/en";

vi.mock("~/components/color-scheme-toggle", () => ({
  ColorSchemeToggle: () => <button type="button">Color scheme</button>,
}));

vi.mock("~/components/language-switcher", () => ({
  LanguageSwitcher: () => <button type="button">Language</button>,
}));

describe("shared public shell", () => {
  it("provides one main landmark and the complete responsive navigation", () => {
    const { container } = renderShell(
      <PublicShell>
        <h1>Public page</h1>
      </PublicShell>,
    );

    expect(container.querySelectorAll("main")).toHaveLength(1);
    expect(container.querySelector("main")?.id).toBe("app-main-content");
    const header = container.querySelector("header");
    expect(header).not.toBeNull();
    const links = within(header as HTMLElement)
      .getAllByRole("link")
      .map((link) => link.getAttribute("href"));
    expect(links).toEqual(
      expect.arrayContaining([
        "/#patients",
        "/#caregivers",
        "/#how-it-works",
        "/features",
        "/pricing",
        "/auth/sign-in",
        "/auth/sign-up",
      ]),
    );
    expect(
      header?.querySelector(
        `summary[aria-label="${en.landing.footer.product.title}"]`,
      ),
    ).not.toBeNull();
  });

  it("makes static pages consume the same shell", () => {
    const { container } = renderShell(
      <StaticPageLayout>
        <h1>Features</h1>
      </StaticPageLayout>,
    );

    expect(container.querySelectorAll("header")).toHaveLength(1);
    expect(container.querySelectorAll("main")).toHaveLength(1);
    expect(container.querySelectorAll("footer")).toHaveLength(1);
    expect(container.querySelector('a[href="/#how-it-works"]')).not.toBeNull();
  });
});

function renderShell(children: React.ReactNode) {
  return render(
    <MemoryRouter>
      <I18nProvider language="en" dictionary={en}>
        {children}
      </I18nProvider>
    </MemoryRouter>,
  );
}
