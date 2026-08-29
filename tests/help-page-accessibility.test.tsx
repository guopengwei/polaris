import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { beforeAll, describe, expect, it, vi } from "vitest";
import { I18nProvider } from "~/lib/i18n/context";
import { en } from "~/lib/i18n/locales/en";
import HelpRoute from "~/routes/help";

vi.mock("~/components/color-scheme-toggle", () => ({
  ColorSchemeToggle: () => null,
}));
vi.mock("~/components/language-switcher", () => ({
  LanguageSwitcher: () => null,
}));

beforeAll(() => {
  Object.defineProperty(window, "matchMedia", {
    writable: true,
    value: vi.fn().mockImplementation((query: string) => ({
      matches: false,
      media: query,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    })),
  });
  globalThis.IntersectionObserver = class {
    observe() {}
    unobserve() {}
    disconnect() {}
  } as unknown as typeof IntersectionObserver;
});

describe("help page accessibility", () => {
  it("searches FAQs and exposes semantic disclosure state", () => {
    render(
      <MemoryRouter>
        <I18nProvider language="en" dictionary={en}>
          <HelpRoute />
        </I18nProvider>
      </MemoryRouter>,
    );

    const search = screen.getByRole("searchbox", { name: "Search" });
    fireEvent.change(search, { target: { value: "delete my account" } });
    expect(screen.getByText("How do I delete my account?")).toBeTruthy();

    const disclosure = screen.getByRole("button", {
      name: "How do I delete my account?",
    });
    expect(disclosure.getAttribute("aria-expanded")).toBe("false");
    const panelId = disclosure.getAttribute("aria-controls");
    expect(panelId).toBeTruthy();
    fireEvent.click(disclosure);
    expect(disclosure.getAttribute("aria-expanded")).toBe("true");
    expect(document.getElementById(panelId ?? "")?.hidden).toBe(false);
  });

  it("offers recovery and contact escalation for no results", () => {
    render(
      <MemoryRouter>
        <I18nProvider language="en" dictionary={en}>
          <HelpRoute />
        </I18nProvider>
      </MemoryRouter>,
    );
    fireEvent.change(screen.getByRole("searchbox", { name: "Search" }), {
      target: { value: "no such polaris answer phrase" },
    });
    expect(screen.getByText(en.common.messages.noResultsFound)).toBeTruthy();
    expect(
      screen.getByRole("button", { name: en.common.actions.clear }),
    ).toBeTruthy();
    expect(
      screen.getAllByRole("link", {
        name: en.staticPages.help.contact.button,
      }).length,
    ).toBeGreaterThan(0);
  });
});
