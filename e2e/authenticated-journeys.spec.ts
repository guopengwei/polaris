import AxeBuilder from "@axe-core/playwright";
import { expect, type Locator, type Page, test } from "@playwright/test";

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

async function submitFutureOnly(row: Locator, reason: string) {
  const form = row.locator("form");
  await form.locator('input[name="reason"]').fill(reason);
  await form.locator('button[value="activate-future-runs"]').click();
}

async function rehearseFutureActivation(page: Page) {
  expect(new URL(page.url()).origin).toBe(
    "https://polaris-app-staging.dpathsg.workers.dev",
  );
  const sha = process.env.GITHUB_SHA;
  expect(sha).toMatch(/^[a-f0-9]{40}$/u);
  const revision = await page.request.get("/polaris-revision.json");
  expect(revision.status()).toBe(200);
  expect((await revision.json()).commit).toBe(sha);
  const releases = page.locator("[data-active-release]");
  const target = releases.locator(
    `[data-release-sha="${sha}"][data-release-status="prepared"]`,
  );
  await expect(target).toHaveCount(1);
  const targetId = (await target.getAttribute("data-release-id")) ?? "";
  expect(targetId).toMatch(/^release-[a-f0-9]{32}$/u);
  const previousActive = await releases.getAttribute("data-active-release");
  const startingRevision = Number(
    await target.locator('input[name="expectedRevision"]').inputValue(),
  );
  await submitFutureOnly(target, "Staging rehearsal for future runs only");
  await expect(releases).toHaveAttribute("data-active-release", targetId);
  const baseline = (await releases.getAttribute("data-previous-release")) ?? "";
  expect(baseline).toMatch(/^release-[a-f0-9]{32}$/u);
  if (previousActive) expect(baseline).toBe(previousActive);
  const rollback = releases.locator(`[data-release-id="${baseline}"]`);
  await expect(rollback.locator('input[name="expectedRevision"]')).toHaveValue(
    String(startingRevision + 1),
  );
  await expect(
    rollback.locator('input[name="expectedActiveReleaseSetId"]'),
  ).toHaveValue(targetId);
  await submitFutureOnly(
    rollback,
    "Restore prior staging release for future runs only",
  );
  await expect(releases).toHaveAttribute("data-active-release", baseline);
  await expect(releases).toHaveAttribute("data-previous-release", targetId);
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
      await rehearseFutureActivation(page);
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
