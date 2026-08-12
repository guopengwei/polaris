import { render, screen, within } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { beforeAll, describe, expect, it, vi } from "vitest";
import { I18nProvider } from "~/lib/i18n/context";
import { en } from "~/lib/i18n/locales/en";
import LandingRoute from "~/routes/index";

vi.mock("~/components/color-scheme-toggle", () => ({
  ColorSchemeToggle: () => <button type="button">Color scheme</button>,
}));

vi.mock("~/components/language-switcher", () => ({
  LanguageSwitcher: () => <button type="button">Language</button>,
}));

class MockIntersectionObserver {
  observe() {}
  unobserve() {}
  disconnect() {}
  takeRecords() {
    return [];
  }
}

beforeAll(() => {
  globalThis.IntersectionObserver =
    MockIntersectionObserver as unknown as typeof IntersectionObserver;

  Object.defineProperty(window, "matchMedia", {
    writable: true,
    value: vi.fn().mockImplementation((query: string) => ({
      matches: false,
      media: query,
      onchange: null,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      addListener: vi.fn(),
      removeListener: vi.fn(),
      dispatchEvent: vi.fn(),
    })),
  });
});

describe("landing page feature introductions", () => {
  it("names patient-direct tools and caregiver-only clinical workflows", () => {
    render(
      <MemoryRouter>
        <I18nProvider language="en" dictionary={en}>
          <LandingRoute />
        </I18nProvider>
      </MemoryRouter>,
    );

    expect(
      screen.getByRole("heading", {
        name: "Start with the tools patients can use directly.",
      }),
    ).toBeTruthy();
    expect(screen.getByRole("heading", { name: "Care guidance" })).toBeTruthy();
    expect(
      screen.getByRole("heading", { name: "Clinical trials" }),
    ).toBeTruthy();
    expect(
      screen.getByRole("heading", { name: "Research contribution" }),
    ).toBeTruthy();

    expect(
      screen.getByRole("heading", {
        name: "Caregiver analysis connects the oncology plan to daily support.",
      }),
    ).toBeTruthy();
    expect(
      screen.getByRole("heading", { name: "Second Opinion" }),
    ).toBeTruthy();
    expect(screen.getByRole("heading", { name: "Deep Research" })).toBeTruthy();
    expect(
      screen.getByRole("heading", { name: "Molecular Tumor Board" }),
    ).toBeTruthy();
    expect(
      screen.getByText(
        /advanced clinical review tools remain available through invited caregivers/i,
      ),
    ).toBeTruthy();
  });

  it("presents fictional workflows without testimonial or rating signals", () => {
    render(
      <MemoryRouter>
        <I18nProvider language="en" dictionary={en}>
          <LandingRoute />
        </I18nProvider>
      </MemoryRouter>,
    );

    const heading = screen.getByRole("heading", {
      name: en.landing.testimonials.heading,
    });
    const examplesSection = heading.closest("section");
    expect(examplesSection).not.toBeNull();

    const examples = within(examplesSection as HTMLElement);
    expect(
      examples.getByText(en.landing.testimonials.description),
    ).toBeTruthy();
    expect(examples.getAllByText("Illustrative scenario")).toHaveLength(3);
    expect(examples.queryByText(/Sarah M\.|David L\.|Jennifer K\./)).toBeNull();
    expect(examplesSection?.querySelector(".lucide-star")).toBeNull();

    for (const workflow of Object.values(en.landing.testimonials.list)) {
      expect(examples.getByText(workflow.quote, { exact: true })).toBeTruthy();
    }
  });
});
