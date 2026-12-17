import { readFileSync } from "node:fs";
import AxeBuilder from "@axe-core/playwright";
import { expect, type Page, type TestInfo, test } from "@playwright/test";
import { enAttention } from "../app/lib/i18n/workspace-copy/en";
import { requireAttentionScenarios } from "../scripts/quality/staging-browser";

// Sign-in requests contain reusable credentials and session cookies.
test.use({ trace: "off" });

type Fixture = {
  password: string;
  ids: Record<string, string>;
  emails: Record<string, string>;
  conditionIds: Record<string, string>;
  docs: Record<string, string>;
};
const scenarios =
  process.env.PLAYWRIGHT_REQUIRE_ATTENTION === "true"
    ? requireAttentionScenarios(
        process.env.PLAYWRIGHT_ATTENTION_FIXTURE_JSON,
        process.env.GITHUB_SHA,
        process.env.PLAYWRIGHT_BASE_URL,
      )
    : null;
const fixturePath = process.env.PLAYWRIGHT_ATTENTION_FIXTURE;
const fixture: Fixture | null = fixturePath
  ? JSON.parse(readFileSync(fixturePath, "utf8"))
  : null;
function getFixture(name: string, info: TestInfo): Fixture {
  const selected = scenarios
    ? scenarios[`${name}-${info.project.use.viewport?.width}`]
    : fixture;
  if (!selected) throw new Error("synthetic_fixture_required");
  return selected;
}
test.setTimeout(120_000);
test.beforeEach(() =>
  test.skip(
    !fixture && !scenarios,
    "Set PLAYWRIGHT_ATTENTION_FIXTURE to a private synthetic staging fixture file.",
  ),
);
async function navigate(page: Page, url: string) {
  expect((await page.goto(url))?.status()).toBe(200);
}
async function checkIssue(
  page: Page,
  patientId: string,
  id: string,
  expectedGroup: string,
) {
  // A pending acknowledgement may close the panel before the command finishes.
  // Only an independent read of this exact issue proves the decision stuck.
  await expect
    .poll(
      async () => {
        const response = await page.request.get(
          `/api/patients/${patientId}/actions`,
          {
            headers: { "Cache-Control": "no-cache" },
          },
        );
        expect(response.status()).toBe(200);
        const { issues } = (await response.json()) as {
          issues: { id: string; group: string }[];
        };
        return issues.find((issue) => issue.id === id)?.group;
      },
      { timeout: 30_000 },
    )
    .toBe(expectedGroup);
}
async function submitDecision(page: Page, name: string, returnPath: string) {
  const panel = page.getByRole("dialog");
  await panel
    .locator("form")
    .getByRole("button", { name, exact: true })
    .click();
  await expect(panel).toBeHidden({ timeout: 30_000 });
  await expect(page).toHaveURL(new URL(returnPath, page.url()).href);
}
async function login(
  page: Page,
  selected: Fixture,
  persona: "patient" | "caregiver" | "viewer",
) {
  await page.context().clearCookies();
  await navigate(page, "/auth/sign-in");
  const email = selected.emails[persona];
  if (!email) throw new Error("synthetic_persona_required");
  await page.locator('input[name="email"]').fill(email);
  await page.locator('input[name="password"]').fill(selected.password);
  await page.locator('button[type="submit"]').click();
  await page.waitForURL(/\/dashboard/u);
  const language = await page.request.post("/settings/language", {
    form: { language: "en" },
    headers: { Origin: new URL(page.url()).origin },
  });
  expect(language.ok()).toBe(true);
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
    const selected = getFixture(workspace, testInfo);
    await login(
      page,
      selected,
      workspace === "patient" ? "patient" : "caregiver",
    );
    const base =
      workspace === "patient"
        ? "/dashboard"
        : workspace === "supported"
          ? `/dashboard/support/patients/${selected.ids.patient}`
          : `/dashboard/managed-patients/${selected.ids.proxy}`;
    const patientId =
      workspace === "managed" ? selected.ids.proxy : selected.ids.patient;
    const width = testInfo.project.use.viewport?.width ?? 1440;
    const documentId = selected.docs[`${workspace}-${width}`];
    if (!patientId || !documentId) throw new Error("missing_document_fixture");
    await checkIssue(page, patientId, `document:${documentId}`, "input");
    const destination = `${base}/documents?lang=en&attention=document%3A${documentId}`;
    await navigate(page, destination);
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
    await navigate(page, destination);
    await expect(panel.locator("#review-diagnoses")).toHaveValue(
      "Synthetic diagnosis",
    );
    await submitDecision(
      page,
      enAttention.saveReview,
      `${base}/documents?lang=en`,
    );
    await checkIssue(page, patientId, `document:${documentId}`, "resolved");
    const conditionId =
      selected.conditionIds[workspace === "managed" ? "proxy" : "patient"];
    await checkIssue(page, patientId, `review:${conditionId}`, "input");
    await navigate(
      page,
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
    await submitDecision(
      page,
      enAttention.condition,
      `${base}/needs-attention?lang=en`,
    );
    await checkIssue(page, patientId, `review:${conditionId}`, "resolved");
    await expect(page.locator(":focus")).toBeVisible();
  });
}
test("Arabic RTL, dark theme and reduced motion keep the manual form accessible", async ({
  page,
}, testInfo) => {
  await page.emulateMedia({ colorScheme: "dark", reducedMotion: "reduce" });
  const selected = getFixture("arabic", testInfo);
  await login(page, selected, "patient");
  const language = await page.request.post("/settings/language", {
    form: { language: "ar" },
    headers: { Origin: new URL(page.url()).origin },
  });
  expect(language.ok()).toBe(true);
  await navigate(
    page,
    `/dashboard/needs-attention?lang=ar&attention=review%3A${selected.conditionIds.patient}`,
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
}, testInfo) => {
  const selected = getFixture("expiry", testInfo);
  await login(page, selected, "viewer");
  await navigate(
    page,
    `/dashboard/support/patients/${selected.ids.patient}/needs-attention?attention=review%3A${selected.conditionIds.patient}`,
  );
  await expect(
    page.getByRole("dialog").locator("#condition-label"),
  ).toBeDisabled();
  const response = await page.request.post(
    `/api/patients/${selected.ids.patient}/actions`,
    {
      data: {
        intent: "resolve",
        issueId: `review:${selected.conditionIds.patient}`,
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
  await login(page, selected, "patient");
  const returnPath = `/dashboard/needs-attention?attention=review%3A${selected.conditionIds.patient}`;
  await navigate(page, returnPath);
  // Make the input valid regardless of whether the synthetic fixture has a
  // source document, so the expired-session request reaches the auth guard.
  const panel = page.getByRole("dialog");
  await panel.getByRole("radio", { name: enAttention.knowledge }).check();
  await panel.locator("#condition-label").fill("Synthetic expiry fixture");
  await page
    .getByRole("dialog")
    .locator("#decision-reason")
    .fill("Not submitted after session expiry");
  const currentPatient = selected.ids.patient;
  if (!currentPatient) throw new Error("missing_patient_fixture");
  await checkIssue(
    page,
    currentPatient,
    `review:${selected.conditionIds.patient}`,
    "input",
  );
  await page.context().clearCookies();
  await page
    .getByRole("dialog")
    .getByRole("button", { name: "Confirm diagnosis", exact: true })
    .click();
  await expect(page).toHaveURL(/\/auth\/sign-in/u);
  expect(new URL(page.url()).searchParams.get("redirectTo")).toBe(returnPath);
  await login(page, selected, "patient");
  await checkIssue(
    page,
    currentPatient,
    `review:${selected.conditionIds.patient}`,
    "input",
  );
});
