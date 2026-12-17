import { readFileSync } from "node:fs";
import AxeBuilder from "@axe-core/playwright";
import { expect, type Page, test } from "@playwright/test";

// Sign-in requests contain reusable credentials and session cookies.
test.use({ trace: "off" });

type Fixture = {
  password: string;
  ids: Record<string, string>;
  emails: Record<string, string>;
  conditionIds: Record<string, string>;
  docs: Record<string, string>;
};
const fixturePath = process.env.PLAYWRIGHT_ATTENTION_FIXTURE;
const fixture: Fixture | null = fixturePath
  ? JSON.parse(readFileSync(fixturePath, "utf8"))
  : null;
function getFixture(): Fixture {
  if (!fixture) throw new Error("synthetic_fixture_required");
  return fixture;
}
test.setTimeout(120_000);
test.beforeEach(() =>
  test.skip(
    !fixture,
    "Set PLAYWRIGHT_ATTENTION_FIXTURE to a private synthetic staging fixture file.",
  ),
);
async function login(page: Page, persona: "patient" | "caregiver" | "viewer") {
  await page.context().clearCookies();
  await page.goto("/auth/sign-in");
  const email = getFixture().emails[persona];
  if (!email) throw new Error("synthetic_persona_required");
  await page.locator('input[name="email"]').fill(email);
  await page.locator('input[name="password"]').fill(getFixture().password);
  await page.locator('button[type="submit"]').click();
  await page.waitForURL(/\/dashboard/u);
  await page.request.post("/settings/language", {
    form: { language: "en" },
    headers: { Origin: new URL(page.url()).origin },
  });
}
async function accessible(page: Page) {
  const issues = (
    await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa"]).analyze()
  ).violations.filter(
    (issue) => issue.impact === "serious" || issue.impact === "critical",
  );
  expect(issues).toEqual([]);
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth,
    ),
  ).toBeLessThanOrEqual(1);
}
for (const workspace of ["patient", "supported", "managed"] as const) {
  test(`${workspace}: guided draft, provider-free review, confirmed decision and navigation return`, async ({
    page,
  }, testInfo) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await login(page, workspace === "patient" ? "patient" : "caregiver");
    const base =
      workspace === "patient"
        ? "/dashboard"
        : workspace === "supported"
          ? `/dashboard/support/patients/${getFixture().ids.patient}`
          : `/dashboard/managed-patients/${getFixture().ids.proxy}`;
    const patientId =
      workspace === "managed"
        ? getFixture().ids.proxy
        : getFixture().ids.patient;
    const width = testInfo.project.use.viewport?.width ?? 1440;
    const documentId = getFixture().docs[`${workspace}-${width}`];
    const destination = `${base}/documents?lang=en&attention=document%3A${documentId}`;
    await page.goto(destination);
    const panel = page.getByRole("dialog");
    await expect(panel.locator("#review-markdown")).toBeVisible();
    await page.route("**/api/patients/*/actions*", async (route) => {
      const body = route.request().postDataJSON() as { intent?: string } | null;
      if (body?.intent === "explain" || body?.intent === "fill") {
        // Preserve React Router's response encoding while simulating provider failure.
        const response = await route.fetch({
          postData: JSON.stringify({
            ...body,
            sourceFingerprint: "simulate_provider_unavailable",
          }),
        });
        await route.fulfill({
          response,
          status: 503,
          body: (await response.text()).replaceAll(
            "stale_evidence",
            "guidance_unavailable",
          ),
        });
      } else await route.continue();
    });
    await panel
      .getByRole("button", { name: "Explain this", exact: true })
      .click();
    await expect(panel.getByText(/Unable to save/u).first()).toBeVisible();
    await panel
      .locator("#review-markdown")
      .fill("Synthetic source record reviewed manually.");
    await panel.locator("#review-diagnoses").fill("Synthetic diagnosis");
    await panel
      .locator("#decision-reason")
      .fill("Confirmed synthetic evidence");
    await panel
      .getByRole("button", { name: "Exclude this record", exact: true })
      .click();
    await expect(
      panel.getByRole("button", { name: "Confirm exclusion", exact: true }),
    ).toBeFocused();
    await panel
      .getByRole("button", { name: "Confirm exclusion", exact: true })
      .hover();
    await accessible(page);
    await panel
      .getByRole("button", { name: "Save for later", exact: true })
      .click();
    await expect(
      panel.getByRole("status").filter({ hasText: "Save for later" }).first(),
    ).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(panel).toBeHidden();
    await expect(page).toHaveURL(new RegExp(`${base}/documents\\?lang=en$`));
    await page.goto(destination);
    await expect(panel.locator("#review-diagnoses")).toHaveValue(
      "Synthetic diagnosis",
    );
    await panel
      .getByRole("button", { name: "Review record", exact: true })
      .click();
    await expect(
      panel.getByRole("status").filter({ hasText: /Saved/u }).first(),
    ).toBeVisible({ timeout: 30_000 });
    const response = await page.request.get(
      `/api/patients/${patientId}/actions`,
    );
    expect(response.status()).toBe(200);
    const result = (await response.json()) as {
      issues: { id: string; group: string }[];
    };
    expect(
      result.issues.find((issue) => issue.id === `document:${documentId}`)
        ?.group,
    ).toBe("resolved");
    await page.keyboard.press("Escape");
    const conditionId =
      getFixture().conditionIds[workspace === "managed" ? "proxy" : "patient"];
    await page.goto(
      `${base}/needs-attention?lang=en&attention=review%3A${conditionId}`,
    );
    await expect(panel.locator("#condition-label")).toBeVisible();
    await panel.getByRole("radio", { name: "Personal knowledge" }).check();
    await panel
      .locator("#condition-label")
      .fill(`Synthetic confirmed condition ${workspace} ${width}`);
    await panel
      .locator("#decision-reason")
      .fill("Synthetic known care history");
    await panel
      .getByRole("button", { name: "Confirm diagnosis", exact: true })
      .hover();
    await accessible(page);
    await panel.evaluate((element) => {
      element.scrollTop = 0;
    });
    await page.screenshot({
      path: testInfo.outputPath(`${workspace}-${width}.png`),
      fullPage: true,
    });
    await panel
      .getByRole("button", { name: "Confirm diagnosis", exact: true })
      .click();
    await expect(
      panel.getByRole("status").filter({ hasText: /Saved/u }).first(),
    ).toBeVisible({ timeout: 30_000 });
    await page.keyboard.press("Escape");
    await expect(page.locator(":focus")).toBeVisible();
  });
}
test("Arabic RTL, dark theme and reduced motion keep the manual form accessible", async ({
  page,
}, testInfo) => {
  await page.emulateMedia({ colorScheme: "dark", reducedMotion: "reduce" });
  await login(page, "patient");
  await page.request.post("/settings/language", {
    form: { language: "ar" },
    headers: { Origin: new URL(page.url()).origin },
  });
  await page.goto(
    `/dashboard/needs-attention?lang=ar&attention=review%3A${getFixture().conditionIds.patient}`,
  );
  await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
  await expect(
    page.getByRole("dialog").locator("#condition-label"),
  ).toBeVisible();
  await page.keyboard.press("Tab");
  await expect(page.locator(":focus")).toBeVisible();
  await accessible(page);
  await page.getByRole("dialog").evaluate((element) => {
    element.scrollTop = 0;
  });
  await page.screenshot({
    path: testInfo.outputPath("arabic-dark.png"),
    fullPage: true,
  });
});
test("View caregivers cannot submit decisions and expired sessions return to sign-in", async ({
  page,
}) => {
  await login(page, "viewer");
  await page.goto(
    `/dashboard/support/patients/${getFixture().ids.patient}/needs-attention?attention=review%3A${getFixture().conditionIds.patient}`,
  );
  await expect(
    page.getByRole("dialog").locator("#condition-label"),
  ).toBeDisabled();
  const response = await page.request.post(
    `/api/patients/${getFixture().ids.patient}/actions`,
    {
      data: {
        intent: "resolve",
        issueId: `review:${getFixture().conditionIds.patient}`,
        expectedRevision: 0,
        sourceFingerprint: "fixture",
        idempotencyKey: "view-denied",
        decision: {
          type: "condition",
          label: "Denied",
          provenance: "personal_knowledge",
          reason: "Denied",
        },
      },
    },
  );
  expect(response.status()).toBe(403);
  await login(page, "patient");
  const returnPath = `/dashboard/needs-attention?attention=review%3A${getFixture().conditionIds.patient}`;
  await page.goto(returnPath);
  await page
    .getByRole("dialog")
    .locator("#decision-reason")
    .fill("Not submitted after session expiry");
  await page.context().clearCookies();
  await page
    .getByRole("dialog")
    .getByRole("button", { name: "Confirm diagnosis", exact: true })
    .click();
  await expect(page).toHaveURL(/\/auth\/sign-in/u);
  expect(new URL(page.url()).searchParams.get("redirectTo")).toBe(returnPath);
});
