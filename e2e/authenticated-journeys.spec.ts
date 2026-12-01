import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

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

for (const persona of PERSONAS) {
  test(`${persona.name} representative route meets authenticated shell contracts`, async ({
    page,
  }) => {
    test.skip(
      !persona.email || !persona.password,
      `Set the PLAYWRIGHT_${persona.name.toUpperCase()} credentials to run this staging check.`,
    );

    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/auth/sign-in");
    await page.locator('input[name="email"]').fill(persona.email ?? "");
    await page.locator('input[name="password"]').fill(persona.password ?? "");
    await page.locator('button[type="submit"]').click();
    await page.waitForURL(/\/dashboard|\/admin/u);
    await page.goto(persona.route);
    await expect(page).toHaveURL((url) => url.pathname === persona.route);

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
    await page.reload();
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth,
    );
    expect(overflow).toBeLessThanOrEqual(1);
  });
}
