import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

const PUBLIC_STATES = [
  "/",
  "/features",
  "/pricing",
  "/auth/sign-in",
  "/auth/forget-password",
  "/auth/check-email",
  "/upload/managed-patient/not-a-real-token",
  "/not-a-real-route",
] as const;

for (const path of PUBLIC_STATES) {
  test(`${path} has a valid accessible shell`, async ({ page }) => {
    expect((await page.goto(path))?.status()).toBe(
      path === "/not-a-real-route" ? 404 : 200,
    );
    await expect(page.locator("main")).toHaveCount(1);
    await expect(page.locator("h1")).toHaveCount(1);

    const skipLink = page.locator('a[href="#app-main-content"]');
    await skipLink.focus();
    await skipLink.click();
    await expect(page.locator("#app-main-content")).toBeFocused();

    const seriousViolations = (
      await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa"]).analyze()
    ).violations.filter(
      (violation) =>
        violation.impact === "serious" || violation.impact === "critical",
    );
    expect(seriousViolations).toEqual([]);

    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth,
    );
    expect(overflow).toBeLessThanOrEqual(1);
  });
}

test("Arabic public shell is RTL without horizontal overflow", async ({
  page,
}) => {
  expect((await page.goto("/?lang=ar"))?.status()).toBe(200);
  await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth,
  );
  expect(overflow).toBeLessThanOrEqual(1);
});
