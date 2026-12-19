// Run against a started disposable fixture after the clean restore drill.
import assert from "node:assert/strict";
import { mkdirSync, readFileSync } from "node:fs";
import { chromium } from "@playwright/test";
import { check } from "./check-page.mjs";
import { fixtureOrigin as base } from "./local-state.mjs";

assert(process.env.POLARIS_V2_REHEARSAL);
const browser = await chromium.launch({
  executablePath: process.env.BROWSER_BIN,
});
const dir = "test-results/v2-insights";
mkdirSync(dir, { recursive: true });
const root = base + "/cases/mei/";
const name = "Sample " + crypto.randomUUID().slice(0, 6);
const errors = [];
async function profile(user) {
  const context = await browser.newContext({
    reducedMotion: "reduce",
    viewport: { width: 1280, height: 900 },
  });
  const page = await context.newPage();
  page.setDefaultTimeout(12000);
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto(base);
  await page.getByText(user, { exact: true }).click();
  await page.waitForURL(user === "Mei" ? base + "/cases/mei" : base + "/inbox");
  return page;
}
try {
  const page = await profile("Mei");
  const other = await profile("Lin");
  for (const [origin, status] of [
    ["https://other.invalid", 403],
    [base, 412],
  ]) {
    const result = await page.request.post(base + "/api/cases/mei/labs", {
      headers: { Origin: origin, "X-Care-View": "expired" },
      data: {},
    });
    assert.equal(result.status(), status);
  }
  const mirror = await page.context().newPage();
  await mirror.goto(root + "labs");
  for (const path of ["timeline", "labs"]) {
    const response = await other.goto(root + path);
    assert.equal(response.status(), 404);
  }
  await page.goto(root + "labs");
  const button = (name) => page.getByRole("button", { name, exact: true });
  const form = page.locator(".insight-form");
  async function add(day, value) {
    await page.getByText("Add a reading", { exact: true }).click();
    for (const [field, text] of Object.entries({
      name,
      date: day,
      token: value,
      unit: "mg/L",
      low: "1",
      high: "4",
    }))
      await form.locator('[name="' + field + '"]').fill(text);
    await button("Save reading").click();
    await form.waitFor({ state: "hidden" });
  }
  await add("2026-04-02", "3.50");
  const series = page.locator(".clinical article").filter({ hasText: name });
  await mirror.getByText(name, { exact: true }).waitFor();
  await add("2026-05-12", "6.00");
  await series.locator(".plot button").first().focus();
  await page.keyboard.press("Enter");
  assert.match(await series.getByRole("status").innerText(), /3.50/);
  await add("2026-05-12", "2.50");
  await series.getByText(/Different values/).waitFor();
  assert.equal(await series.locator(".plot").count(), 0);
  await series
    .locator("tr")
    .filter({ hasText: "2.50" })
    .getByRole("button")
    .click();
  await series.locator(".plot").waitFor();
  console.log(
    "Patient tabs, private routes, same-day conflicts and keyboard graph passed",
  );
  await page.goto(root + "timeline");
  const plan = page.locator('.timeline a[href*="/plan#entry-"]').first();
  if (await plan.count()) {
    const url = await plan.getAttribute("href");
    await plan.click();
    await page.locator("article:target").waitFor();
    assert.equal(page.url(), base + url);
    await page.goto(root + "timeline");
    console.log("Care Plan anchor passed");
  }
  await page.getByText("Add a milestone", { exact: true }).click();
  await form.locator("[name=date]").fill("2026-04-02");
  await form.locator("[name=title]").fill("=" + name);
  await form.locator("textarea").fill('Synthetic, "note"');
  await button("Save milestone").click();
  await page.getByText("=" + name, { exact: true }).waitFor();
  await page.getByRole("searchbox").fill(name);
  await button("Track").click();
  assert.equal(await page.locator(".timeline article").count(), 1);
  const download = page.waitForEvent("download");
  await button("Download CSV").click();
  const contents = readFileSync(await (await download).path(), "utf8");
  assert(
    contents.includes("'=" + name) && contents.includes('Synthetic, ""note""'),
  );
  await page.emulateMedia({ media: "print" });
  assert(!(await page.locator(".case-nav").isVisible()));
  assert(!(await page.locator(".timeline-controls").isVisible()));
  await page.pdf({ path: dir + "/timeline.pdf" });
  await page.emulateMedia({ media: "screen" });
  await button("Remove").click();
  await page
    .getByText("=" + name, { exact: true })
    .waitFor({ state: "detached" });
  console.log("Filtered CSV, print and removal passed");
  await page.goto(root + "records");
  const file = name + ".txt";
  const excerpt = "PSA: 5.40 ng/mL H (0-4)";
  await page.getByLabel("Sample file").setInputFiles({
    name: file,
    mimeType: "text/plain",
    buffer: Buffer.from(
      "Report date: 2026-04-15\n" + excerpt + "\nHER2: Positive (3+)",
    ),
  });
  await button("Upload").click();
  const report = page
    .locator(".library-list section")
    .filter({ hasText: file })
    .first();
  await report.getByText("Ready", { exact: true }).waitFor();
  await report.getByLabel("Exact excerpt").fill(excerpt);
  await report.getByRole("button", { name: "Confirm excerpt" }).click();
  await report.getByText("Patient confirmed", { exact: true }).waitFor();
  await mirror
    .locator(".clinical .evidence")
    .filter({ hasText: excerpt })
    .first()
    .waitFor();
  const source = mirror
    .locator(".clinical .evidence")
    .filter({ hasText: excerpt })
    .first()
    .getByRole("link");
  await source.click();
  await mirror.locator("h3:target").waitFor();
  await page.goto(root + "insights?tool=assistant");
  await page.getByLabel(file).check();
  await page.getByLabel("Optional title").fill(name);
  await button("New conversation").click();
  await page.getByLabel("Message", { exact: true }).fill("I cannot breathe");
  await page.locator(".clinical [role=alert]").waitFor();
  await button("Save in this thread without Gemini").click();
  await page
    .locator(".clinical article")
    .filter({ hasText: "I cannot breathe" })
    .waitFor();
  await mirror
    .getByRole("button", { name: "Withdraw excerpt", exact: true })
    .filter({ visible: true })
    .first()
    .waitFor();
  await mirror
    .locator("section:has(h3:target)")
    .last()
    .getByRole("button", { name: "Withdraw excerpt" })
    .click();
  await page.getByText("Records updated", { exact: true }).first().waitFor();
  assert(!(await page.content()).includes("I cannot breathe"));
  page.once("dialog", (d) => d.accept());
  await page
    .getByRole("button", { name: "Delete conversation" })
    .first()
    .click();
  await page
    .locator(".clinical")
    .getByText(/Records updated/)
    .first()
    .waitFor({ state: "detached" });
  console.log(
    "Reviewed upload, exact anchor, urgent interception, withdrawal and stale deletion passed",
  );
  for (const width of [390, 1280])
    for (const lang of ["en", "zh", "ar"]) {
      await page
        .context()
        .addCookies([{ name: "polaris_v2_lang", value: lang, url: base }]);
      await page.setViewportSize({ width, height: 900 });
      await page.emulateMedia({
        colorScheme: lang === "ar" ? "dark" : "light",
      });
      for (const path of [
        "labs",
        "timeline",
        "insights?tool=assistant",
        "insights?tool=trials",
      ]) {
        await page.goto(root + path);
        await page.locator(".clinical").first().waitFor();
        assert.equal(await page.locator("html").getAttribute("lang"), lang);
        await check(page);
        await page.screenshot({
          path:
            dir +
            "/" +
            path.split("=").at(-1) +
            "-" +
            lang +
            "-" +
            width +
            ".png",
        });
        await page.evaluate(() => {
          document.documentElement.style.fontSize = "200%";
        });
        await check(page);
      }
      console.log("Axe and overflow passed", width, lang);
    }
  // Hold a successful response while a second tab changes the account.
  await page
    .context()
    .addCookies([{ name: "polaris_v2_lang", value: "en", url: base }]);
  await page.goto(root + "labs");
  const sent = Promise.withResolvers();
  const release = Promise.withResolvers();
  await page.route(
    "**/api/cases/mei/labs",
    async (route) => {
      const response = await route.fetch();
      sent.resolve(response.status());
      await release.promise;
      await route.fulfill({ response }).catch(() => {});
    },
    { times: 1 },
  );
  await page.getByText("Add a reading", { exact: true }).click();
  for (const [field, text] of Object.entries({
    name,
    date: "2026-06-01",
    token: "4",
    unit: "mg/L",
  }))
    await form.locator('[name="' + field + '"]').fill(text);
  await button("Save reading").click();
  try {
    assert.equal(await sent.promise, 200);
    const replacement = await page.context().newPage();
    await replacement.goto(base);
    await replacement.getByText("Ari", { exact: true }).click();
    await replacement.waitForURL(base + "/cases/ari");
    await page.waitForURL(base + "/?session=changed");
  } finally {
    release.resolve();
  }
  assert(!(await page.content()).includes(name));
  console.log("Account switch during a pending response passed");
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
