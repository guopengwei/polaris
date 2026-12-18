import assert from "node:assert/strict";
import { mkdirSync } from "node:fs";
import { chromium } from "@playwright/test";
import { check } from "./check-page.mjs";
import { applyForDrill } from "./credential-demo.mjs";
import { fixtureOrigin as base } from "./local-state.mjs";

assert(
  process.env.POLARIS_V2_REHEARSAL &&
    process.env.V2_OWNED_REHEARSAL === process.env.POLARIS_V2_REHEARSAL,
);
mkdirSync("test-results", { recursive: true });
const browser = await chromium.launch({
  executablePath: process.env.BROWSER_BIN,
});
const records = `${base}/cases/mei/records`;
const timeline = (page) => page.locator(".record-timeline");
async function profile(name) {
  const context = await browser.newContext({ reducedMotion: "reduce" });
  const page = await context.newPage();
  page.setDefaultTimeout(15000);
  await page.goto(base);
  await page.getByText(name, { exact: true }).click();
  await page.waitForURL(base + (name === "Mei" ? "/cases/mei" : "/inbox"));
  return page;
}

async function confirm(page, date, excerpt) {
  await page.getByLabel("Sample file").setInputFiles({
    name: "rows.txt",
    mimeType: "text/plain",
    buffer: Buffer.from(
      `📎 Report ${date}\n${excerpt}\n2026-10-03 | Unselected | 40 | mg | reported`,
    ),
  });
  await page.getByRole("button", { name: "Upload", exact: true }).click();
  const report = page
    .locator("section")
    .filter({ has: page.getByRole("blockquote").filter({ hasText: excerpt }) })
    .last();
  await report.getByLabel("Report date").fill(date);
  await report.getByLabel("Exact excerpt").fill(excerpt);
  await report.getByRole("button", { name: "Confirm excerpt" }).click();
  await report.getByText("Patient confirmed").waitFor();
  return report;
}

async function capture(page, lang, width, scale) {
  await page.setViewportSize({ width, height: 900 });
  await page.emulateMedia({ colorScheme: lang === "ar" ? "dark" : "light" });
  await page.locator("header select").selectOption(lang);
  await page.locator(`html[lang="${lang}"]`).waitFor();
  const panel = timeline(page);
  await panel.evaluate((element, size) => {
    document.documentElement.style.fontSize = `${size}%`;
    element.open = true;
  }, scale);
  await check(page);
  assert.equal(await panel.getByRole("link").count(), 3);
  assert.equal(await panel.getByRole("row").count(), 5);
  for (const cell of await panel.locator("td:has(strong)").all()) {
    const value = await cell.locator("strong").boundingBox();
    const unit = await cell.locator("bdi").last().boundingBox();
    assert(
      value && unit && value.x + value.width <= unit.x + 1,
      "Keep each value before its Latin unit",
    );
  }
  const height = await panel.evaluate(async (el) => {
    await document.fonts.ready;
    return Math.ceil(el.getBoundingClientRect().height) + 80;
  });
  await page.setViewportSize({ width, height: Math.max(900, height) });
  await panel.evaluate((el) => el.scrollIntoView({ block: "center" }));
  await panel.screenshot({
    path: `test-results/care-space-timeline-${lang}.png`,
  });
}

try {
  const mei = await profile("Mei");
  const uma = await profile("Uma");
  await applyForDrill(uma);
  const reviewer = await profile("Reviewer");
  await reviewer.getByLabel("Applicant").selectOption("uma");
  await reviewer.getByText("Approve for one hour").click();
  await reviewer.waitForURL("**/inbox");
  await mei.goto(`${base}/cases/mei/circle`);
  await mei.getByLabel("Invite someone").selectOption("uma@example.test");
  await mei.getByLabel("Access").selectOption("physician");
  await mei.getByRole("button", { name: "Invite", exact: true }).click();
  await mei.getByText("Invitation saved in their inbox").waitFor();
  await uma.reload();
  await uma.getByText(/Accept · Physician drill/).click();
  await uma.waitForURL(`${base}/cases/mei`);
  await uma.goto(records);
  await mei.goto(records);
  const first = await confirm(
    mei,
    "2026-11-21",
    "令和8年11月14日 | Sample A | 7.20 | mg/L | uncertain\n2026-11-14 | Sample A | 0.3 | g/L | reported",
  );
  const excerpt = "2026-11-08 | Sample A | 3.50 | mg/L | reported";
  const second = await confirm(mei, "2026-11-28", excerpt);
  const own = timeline(mei);
  await own.locator("summary").press("Enter");
  assert.equal(await own.getByRole("link").count(), 3);
  assert(!(await own.innerText()).includes("Unselected"));
  const mg = (panel) => panel.getByRole("table", { name: "Sample A · mg/L" });
  const source = mg(own).getByRole("link").first();
  await source.press("Enter");
  await second.locator("h2:target:focus").waitFor();
  const oldReview = await source.getAttribute("href");
  await second.getByLabel("Report date").fill("2026-11-29");
  await second.getByRole("button", { name: "Confirm excerpt" }).click();
  await source.getByText("2026-11-29").waitFor();
  assert.notEqual(await source.getAttribute("href"), oldReview);
  assert.equal(await own.getByRole("link").count(), 3);
  assert.equal(await mg(own).locator("time").first().innerText(), "2026-11-08");
  const shared = timeline(uma);
  assert.equal(await shared.count(), 0);
  const share = async (report) => {
    await report
      .getByRole("button", { name: "Share original and excerpt with Uma" })
      .click();
    await report.getByText("Shared with Uma", { exact: true }).waitFor();
  };
  await share(first);
  await shared.locator("summary").press("Enter");
  assert.equal(await shared.getByRole("link").count(), 2);
  assert(!(await uma.content()).includes("3.50"));
  assert(!(await uma.content()).includes("Unselected"));
  await share(second);
  await shared.getByText("3.50", { exact: true }).waitFor();
  assert.deepEqual(await mg(shared).locator("tbody strong").allTextContents(), [
    "3.50",
    "7.20",
  ]);
  assert.equal(await shared.getByRole("table").count(), 2);
  await mg(shared).getByRole("link").last().press("Enter");
  await uma
    .locator("article:target:focus")
    .getByText("Inspect original")
    .waitFor();
  assert.equal(await uma.getByLabel(/I inspected/).count(), 0);
  console.log(
    "Reviewed excerpts, assignment scope, dates, units and keyboard links passed",
  );
  for (const options of [
    ["en", 1440, 100],
    ["zh", 375, 200],
    ["ar", 375, 200],
  ])
    await capture(uma, ...options);
  const loaded = await uma.evaluate(() => performance.timeOrigin);
  await first.getByRole("button", { name: "Withdraw excerpt" }).click();
  await first.getByText("Withdrawn").waitFor();
  await shared
    .getByText("7.20", { exact: true })
    .waitFor({ state: "detached" });
  assert.equal(await shared.getByRole("link").count(), 1);
  assert.equal(await own.getByRole("link").count(), 1);
  assert(!(await uma.content()).includes("7.20"));
  await second.getByText("Stop sharing this source with Uma").click();
  // The physician can receive the hint before the patient receives the
  // response. Hold it so an unrelated next action cannot silently vanish.
  const release = Promise.withResolvers();
  const dispute = second.getByRole("button", { name: "Dispute and exclude" });
  await mei.route(
    "**/api/cases/mei/actions",
    async (route) => {
      const response = await route.fetch();
      await release.promise;
      await route.fulfill({ response });
    },
    { times: 1 },
  );
  try {
    await second.getByRole("button", { name: "Confirm stop sharing" }).click();
    await shared.waitFor({ state: "detached" });
    assert(!(await uma.content()).includes("3.50"));
    assert.equal(await uma.evaluate(() => performance.timeOrigin), loaded);
    assert.equal(await own.getByRole("link").count(), 1);
    assert(await dispute.isDisabled());
    assert(
      await second
        .getByRole("button", { name: "Withdraw excerpt" })
        .isDisabled(),
    );
    assert(
      await second
        .getByRole("button", { name: "Confirm excerpt" })
        .isDisabled(),
    );
  } finally {
    release.resolve();
  }
  await mei.getByText("Sharing stopped", { exact: true }).waitFor();
  await dispute.click();
  await mei
    .getByText("Excluded until reviewed", { exact: true })
    .first()
    .waitFor();
  await own.waitFor({ state: "detached" });
  console.log(
    "English, Chinese and Arabic, open-tab withdrawal, stop and dispute passed",
  );
  // Reusing identical words must not carry an attestation to a corrected date.
  await uma.locator("header select:enabled").selectOption("en");
  await uma.locator('html[lang="en"] header select:enabled').waitFor();
  const reportDate = second.getByLabel("Report date");
  const confirmExcerpt = second.getByRole("button", {
    name: "Confirm excerpt",
  });
  await reportDate.fill("2026-11-29");
  await second.getByLabel("Exact excerpt").fill(excerpt);
  await confirmExcerpt.click();
  await second.getByText("Patient confirmed").waitFor();
  await own.locator("summary").press("Enter");
  assert.equal(await own.getByRole("link").count(), 1);
  assert.equal(await shared.count(), 0);
  await share(second);
  const inspect = uma.getByText("Inspect original");
  const download = uma.waitForEvent("download");
  await inspect.click();
  assert.equal(await (await download).failure(), null);
  const reply = "Private review of the November 29 version";
  await uma.getByLabel(/I inspected/).check();
  await uma.getByLabel(/Reviewed reply/).fill(reply);
  await uma.getByText("Attest and share reply").click();
  const current = second.getByRole("region", { name: "Physician replies" });
  await current.getByText(reply).waitFor();
  await current.getByText("2026-11-29").waitFor();
  await reportDate.fill("2026-11-30");
  await confirmExcerpt.click();
  await source.getByText("2026-11-30").waitFor();
  await current.waitFor({ state: "detached" });
  await shared.waitFor({ state: "detached" });
  assert.equal(await mg(own).locator("time").innerText(), "2026-11-08");
  await second.getByText("Review history", { exact: true }).press("Enter");
  const prior = second.getByRole("region", {
    name: "Replies to an earlier version",
  });
  await prior.getByText(reply).waitFor();
  await prior.getByText("2026-11-29").waitFor();
  await check(mei);
  await share(second);
  await inspect.waitFor();
  assert.equal(await uma.getByLabel(/I inspected/).count(), 0);
  assert(!(await uma.content()).includes(reply));
  assert.equal(await current.count(), 0);
  console.log(
    "Date correction retained the prior reply in private history and required a fresh inspection for identical words",
  );
} finally {
  await browser.close();
}
