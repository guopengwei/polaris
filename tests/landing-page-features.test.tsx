import { existsSync } from "node:fs";
import { resolve } from "node:path";
import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { beforeAll, describe, expect, it, vi } from "vitest";
import { KNOWN_LANGUAGES } from "~/lib/i18n/config";
import { I18nProvider } from "~/lib/i18n/context";
import { getMergedDictionary } from "~/lib/i18n/dictionaries.sync.server";
import { en } from "~/lib/i18n/locales/en";
import LandingRoute, { meta } from "~/routes/index";

const LANDING_ASSETS = [
  "care-conversation-hero-480.webp",
  "care-conversation-hero-720.webp",
  "care-conversation-hero.webp",
  "caregiver-consultation-480.webp",
  "caregiver-consultation-800.webp",
  "caregiver-consultation-social.webp",
  "caregiver-consultation.webp",
  "records-organized-480.webp",
  "records-organized-800.webp",
  "records-organized.webp",
] as const;

const REMOVED_CARE_JOURNEY_COPY = {
  heading: "Illustrative care-journey examples",
  scenarioLabel: "Illustrative scenario",
  patientQuote:
    "I used Polaris to organize trial questions and then asked my clinician and the trial site to verify the criteria.",
} as const;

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
    const molecularTumorBoardHeading = screen.getByRole("heading", {
      name: "Molecular Tumor Board",
    });
    const clinicalTrialMatchingHeading = screen.getByRole("heading", {
      name: "Clinical Trial Matching",
    });
    const molecularTumorBoardCard =
      molecularTumorBoardHeading.closest("article");
    const clinicalTrialMatchingCard =
      clinicalTrialMatchingHeading.closest("article");
    expect(molecularTumorBoardCard?.nextElementSibling).toBe(
      clinicalTrialMatchingCard,
    );
    expect(clinicalTrialMatchingCard?.closest("section")?.id).toBe(
      "caregivers",
    );
    expect(
      screen.getByText(
        /advanced clinical review tools remain available through invited caregivers/i,
      ),
    ).toBeTruthy();
  });

  it.each(KNOWN_LANGUAGES)(
    "omits illustrative care-journey examples in $label",
    ({ code }) => {
      const dictionary = getMergedDictionary(code);
      const { container } = render(
        <MemoryRouter>
          <I18nProvider language={code} dictionary={dictionary}>
            <LandingRoute />
          </I18nProvider>
        </MemoryRouter>,
      );

      expect(container.querySelector("blockquote"), code).toBeNull();
      expect(
        screen
          .getByRole("heading", {
            name: dictionary.landing.howItWorks.heading,
          })
          .closest("section")?.nextElementSibling,
        code,
      ).toBe(
        screen
          .getByRole("heading", { name: dictionary.landing.cta.heading })
          .closest("section"),
      );

      if (code !== "en") {
        return;
      }

      expect(
        screen.queryByRole("heading", {
          name: REMOVED_CARE_JOURNEY_COPY.heading,
        }),
      ).toBeNull();
      expect(
        screen.queryByText(REMOVED_CARE_JOURNEY_COPY.scenarioLabel),
      ).toBeNull();
      expect(
        screen.queryByText(REMOVED_CARE_JOURNEY_COPY.patientQuote),
      ).toBeNull();
    },
  );

  it("keeps the redesigned hierarchy, imagery, and signup intent coherent", () => {
    const { container } = render(
      <MemoryRouter>
        <I18nProvider language="en" dictionary={en}>
          <LandingRoute />
        </I18nProvider>
      </MemoryRouter>,
    );

    const primaryHeadings = screen.getAllByRole("heading", { level: 1 });
    expect(primaryHeadings).toHaveLength(1);
    expect(primaryHeadings[0]?.textContent).toContain(en.landing.hero.title);
    expect(primaryHeadings[0]?.textContent).toContain(
      en.landing.hero.highlight,
    );

    const landingImages = container.querySelectorAll(
      'img[src^="/images/landing/"]',
    );
    expect(landingImages).toHaveLength(3);
    expect(landingImages[0]?.getAttribute("srcset")).toContain(
      "care-conversation-hero-480.webp 480w",
    );
    expect(landingImages[0]?.getAttribute("fetchpriority")).toBeNull();
    expect(landingImages[0]?.parentElement?.className).toContain(
      "aspect-[16/10]",
    );
    expect(landingImages[1]?.getAttribute("srcset")).toContain(
      "records-organized-480.webp 480w",
    );
    expect(landingImages[2]?.getAttribute("srcset")).toContain(
      "caregiver-consultation-480.webp 480w",
    );
    expect(landingImages[2]?.className).toContain("hidden");

    for (const footerLink of container.querySelectorAll("footer a")) {
      expect(footerLink.className).toContain("min-h-11");
    }

    for (const asset of LANDING_ASSETS) {
      expect(
        existsSync(resolve(process.cwd(), "public/images/landing", asset)),
        `Missing landing asset: ${asset}`,
      ).toBe(true);
    }

    expect(
      screen
        .getByRole("link", { name: en.auth.signUp.roles.patient.label })
        .getAttribute("href"),
    ).toBe("/auth/sign-up?intent=patient");
    expect(
      screen
        .getByRole("link", {
          name: en.auth.signUp.roles.caregiver_support.label,
        })
        .getAttribute("href"),
    ).toBe("/auth/sign-up?intent=caregiver");
    expect(
      screen
        .getByRole("link", {
          name: en.common.roles.caregiver_family_doctor,
        })
        .getAttribute("href"),
    ).toBe("/auth/sign-up?intent=clinician");

    const main = container.querySelector("main");
    expect(main).not.toBeNull();
    expect(main?.textContent).not.toMatch(/[—–]/);
  });

  it("publishes a correctly proportioned social preview", () => {
    const descriptors = meta({
      matches: [{ id: "root", data: { dictionary: en } }],
    } as unknown as Parameters<typeof meta>[0]);

    expect(descriptors).toContainEqual({
      property: "og:image",
      content:
        "https://polaris.dpath.ai/images/landing/caregiver-consultation-social.webp",
    });
    expect(descriptors).toContainEqual({
      property: "og:image:width",
      content: "1200",
    });
    expect(descriptors).toContainEqual({
      property: "og:image:height",
      content: "630",
    });
    expect(descriptors).toContainEqual({
      name: "twitter:image:alt",
      content:
        "Two adults reviewing notes during a care planning conversation.",
    });
  });
});
