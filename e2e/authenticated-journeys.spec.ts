import { mkdir, writeFile } from "node:fs/promises";
import { dirname } from "node:path";
import AxeBuilder from "@axe-core/playwright";
import { expect, type Page, type TestInfo, test } from "@playwright/test";
import { type RehearsalState, rehearseRelease } from "./release-rehearsal";

// Sign-in requests contain reusable credentials and session cookies.
test.use({ trace: "off" });

const PERSONAS = [
  {
    name: "patient",
    email: process.env.PLAYWRIGHT_PATIENT_EMAIL,
    password: process.env.PLAYWRIGHT_PATIENT_PASSWORD,
    route: "/dashboard/reports",
  },
  {
    name: "caregiver",
    email: process.env.PLAYWRIGHT_CAREGIVER_EMAIL,
    password: process.env.PLAYWRIGHT_CAREGIVER_PASSWORD,
    route: "/dashboard/support/queue",
  },
  {
    name: "administrator",
    email: process.env.PLAYWRIGHT_ADMIN_EMAIL,
    password: process.env.PLAYWRIGHT_ADMIN_PASSWORD,
    route: "/admin/operations",
  },
] as const;

async function rehearseFutureActivation(page: Page, testInfo: TestInfo) {
  const origin = "https://polaris-app-staging.dpathsg.workers.dev";
  expect(new URL(page.url()).origin).toBe(origin);
  const sha = process.env.GITHUB_SHA;
  const targetId = process.env.STAGING_PREPARED_RELEASE_ID ?? "";
  expect(sha).toMatch(/^[a-f0-9]{40}$/u);
  expect(targetId).toMatch(/^release-[a-f0-9]{32}$/u);
  const revision = await page.request.get("/polaris-revision.json");
  expect(revision.status()).toBe(200);
  expect((await revision.json()).commit).toBe(sha);
  const rehearsalPage = "/admin/operations?releaseRehearsal=1";
  async function read(): Promise<RehearsalState> {
    expect((await page.goto(rehearsalPage))?.status()).toBe(200);
    const content = await page
      .locator("[data-active-release]")
      .getAttribute("data-release-rehearsal");
    if (!content)
      throw new Error("The staging release baseline could not be verified.");
    return JSON.parse(content) as RehearsalState;
  }
  const baseline = await read();
  const target = page.locator(`[data-release-id="${targetId}"]`);
  await expect(target).toHaveAttribute("data-release-sha", sha ?? "");
  await rehearseRelease(baseline, targetId, {
    read,
    record: async (evidence) => {
      await expect(target).toHaveAttribute("data-release-status", "prepared");
      const path = testInfo.outputPath("release-rehearsal.json");
      await mkdir(dirname(path), { recursive: true });
      await writeFile(path, JSON.stringify(evidence));
    },
    change: async (change) => {
      // Use the same authenticated form action with the frozen revision.
      // A reload or concurrent operator cannot silently replace its CAS inputs.
      const response = await page.request.post(rehearsalPage, {
        headers: { Origin: origin, Referer: `${origin}${rehearsalPage}` },
        form: {
          intent: "activate-future-runs",
          releaseSetId: change.targetId,
          expectedActiveReleaseSetId: change.expectedActiveId ?? "",
          expectedRevision: String(change.expectedRevision),
          reason: change.reason,
        },
        maxRedirects: 0,
      });
      expect(response.status()).toBe(302);
    },
  });
  expect((await page.goto("/admin/operations"))?.status()).toBe(200);
}

for (const persona of PERSONAS) {
  test(`${persona.name} representative route meets authenticated shell contracts`, async ({
    page,
  }, testInfo) => {
    test.skip(
      !persona.email || !persona.password,
      `Set the PLAYWRIGHT_${persona.name.toUpperCase()} credentials to run this staging check.`,
    );

    await page.emulateMedia({ reducedMotion: "reduce" });
    expect((await page.goto("/auth/sign-in"))?.status()).toBe(200);
    await page.locator('input[name="email"]').fill(persona.email ?? "");
    await page.locator('input[name="password"]').fill(persona.password ?? "");
    await page.locator('button[type="submit"]').click();
    await page.waitForURL(/\/dashboard|\/admin/u);
    expect((await page.goto(persona.route))?.status()).toBe(200);
    await expect(page).toHaveURL((url) => url.pathname === persona.route);
    if (
      persona.name === "administrator" &&
      testInfo.project.name === "chromium-1440" &&
      process.env.STAGING_FUTURE_ACTIVATION_REHEARSAL === "true"
    ) {
      test.slow();
      await rehearseFutureActivation(page, testInfo);
    }

    await expect(page.locator("main#app-main-content")).toHaveCount(1);
    await expect(page.locator("h1")).toHaveCount(1);
    await page.keyboard.press("Tab");
    await expect(page.locator(":focus")).toBeVisible();

    const seriousViolations = (
      await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa"]).analyze()
    ).violations.filter(
      (violation) =>
        violation.impact === "serious" || violation.impact === "critical",
    );
    expect(seriousViolations).toEqual([]);

    await page.emulateMedia({ colorScheme: "dark", reducedMotion: "reduce" });
    expect((await page.reload())?.status()).toBe(200);
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth,
    );
    expect(overflow).toBeLessThanOrEqual(1);
  });
}
