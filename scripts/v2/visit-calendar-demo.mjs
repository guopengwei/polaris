import assert from "node:assert/strict";
import { check, checkDoubleText } from "./check-page.mjs";
import { fixtureOrigin } from "./local-state.mjs";
import { viewHeaders } from "./session-demo.mjs";

// Use a disposable case with no other appointments. No further writes
// should be necessary for the open tab to change which visit it shows.
export async function visitRollover(browser) {
  if (
    !process.env.POLARIS_V2_REHEARSAL ||
    process.env.V2_OWNED_REHEARSAL !== process.env.POLARIS_V2_REHEARSAL
  )
    return;
  const context = await browser.newContext();
  try {
    const page = await context.newPage();
    page.setDefaultTimeout(15000);
    await page.goto(fixtureOrigin);
    await page.getByText("Ari", { exact: true }).click();
    const today = fixtureOrigin + "/cases/ari";
    await page.waitForURL(today);
    const headers = await viewHeaders(page);
    const start = Date.now();
    for (const [text, offset] of [
      ["First appointment", 6000],
      ["Following appointment", 48 * 3600000 + 12000],
    ]) {
      const response = await page.request.post(
        fixtureOrigin + "/api/cases/ari/actions",
        {
          headers,
          data: {
            key: crypto.randomUUID(),
            input: {
              kind: "visit",
              text,
              zone: "UTC",
              at: new Date(start + offset).toISOString(),
            },
          },
        },
      );
      assert.equal(response.status(), 200);
    }
    await page.goto(today);
    const loaded = await page.evaluate(() => performance.timeOrigin);
    await page.getByText("First appointment", { exact: true }).waitFor();
    const draft = page.getByLabel("Symptom log");
    await draft.fill("Unsent local check-in");
    await page.getByText("Following appointment", { exact: true }).waitFor();
    assert.equal(
      await page.getByText("First appointment", { exact: true }).count(),
      0,
    );
    await page.getByText("Prepare for this visit").click();
    const notice = page.getByText(/Your visit is within 48 hours/);
    assert.equal(await notice.count(), 0);
    await notice.waitFor();
    assert.equal(await draft.inputValue(), "Unsent local check-in");
    assert.equal(await page.evaluate(() => performance.timeOrigin), loaded);
    console.log(
      "Open Today changed visits and opened preparation without losing unsaved text",
    );
  } finally {
    await context.close();
  }
}

// Wait for the fonts and reflow before measuring a panel taller than the
// viewport. Include both edges of the card, including in RTL.
async function capturePreparation(page, panel, path) {
  const viewport = page.viewportSize();
  try {
    const height = await panel.evaluate(async (node) => {
      window.scrollTo(0, 0);
      await document.fonts.ready;
      return Math.ceil(node.getBoundingClientRect().bottom) + 300;
    });
    await page.setViewportSize({ ...viewport, height });
    const clip = await panel.evaluate(async (node) => {
      await document.fonts.ready;
      await new Promise((resolve) => requestAnimationFrame(resolve));
      const bounds = node.getBoundingClientRect();
      const y = Math.max(0, Math.floor(bounds.top) - 12);
      return {
        x: 0,
        y,
        width: innerWidth,
        height: Math.ceil(bounds.bottom) + 12 - y,
      };
    });
    const png = await page.screenshot({ path, clip });
    assert.equal(png.readUInt32BE(16), clip.width);
    assert.equal(png.readUInt32BE(20), clip.height);
  } finally {
    await page.setViewportSize(viewport);
  }
}

export async function reviewPreparation(browser, page) {
  if (
    process.env.POLARIS_V2_REHEARSAL &&
    process.env.V2_OWNED_REHEARSAL === process.env.POLARIS_V2_REHEARSAL
  ) {
    const preview = page
      .locator("details[open]")
      .filter({ hasText: "Prepare for this visit" });
    const links = preview.getByRole("link", { name: /Reply from Kai/ });
    assert.equal(await links.count(), 2);
    const dose = preview.getByRole("link", { name: /1.00 ml/ });
    assert.match(await dose.innerText(), /As needed/);
    assert.match(await dose.innerText(), /America\/Los_Angeles/);
    assert.match(
      await preview.getByRole("link", { name: /1.50 mL/ }).innerText(),
      /Scheduled/,
    );
    assert(!(await preview.innerText()).includes("1.25 ml"));
    assert.match(await preview.innerText(), /Sample regimen.*Cycle 2/);
    await page.setViewportSize({ width: 375, height: 900 });
    await check(page);
    await capturePreparation(
      page,
      preview,
      "test-results/care-space-visit-preparation.png",
    );
    for (const link of await links.all()) {
      const iso = await link.locator("time").getAttribute("datetime");
      const description = await link.getAttribute("aria-describedby");
      await link.focus();
      await page.keyboard.press("Enter");
      const card = page.locator("article:target:focus");
      await card.getByText("Reply from Kai", { exact: true }).waitFor();
      assert(description);
      assert.match(
        await card.locator("#" + description).innerText(),
        /Synthetic review|Lost coverage/,
      );
      assert.equal(
        await card.locator(".observation time").getAttribute("datetime"),
        iso,
      );
      assert(!(await card.innerText()).includes("Sample Situation"));
    }
    await page.setViewportSize({ width: 1280, height: 900 });
    const context = await browser.newContext({
      storageState: await page.context().storageState(),
      viewport: { width: 375, height: 900 },
      colorScheme: "dark",
      reducedMotion: "reduce",
    });
    try {
      const enlarged = await context.newPage();
      for (const [lang, prepare, reply] of [
        ["en", "Prepare for this visit", "Reply from Kai"],
        ["zh", "准备就诊", "回复人 Kai"],
        ["ar", "الاستعداد لهذه الزيارة", "رد من Kai"],
      ]) {
        await context.addCookies([
          { name: "polaris_v2_lang", value: lang, url: fixtureOrigin },
        ]);
        await enlarged.goto(fixtureOrigin + "/cases/mei");
        await enlarged.locator("header select:enabled").waitFor();
        await enlarged.getByText(prepare, { exact: true }).click();
        const detail = enlarged
          .locator("details[open]")
          .filter({ hasText: prepare });
        assert.equal(await detail.getByText(reply, { exact: true }).count(), 2);
        assert.equal(
          await enlarged.locator("html").getAttribute("dir"),
          lang === "ar" ? "rtl" : "ltr",
        );
        await checkDoubleText(enlarged);
        if (lang === "ar")
          await capturePreparation(
            enlarged,
            detail,
            "test-results/care-space-visit-preparation-ar.png",
          );
      }
    } finally {
      await context.close();
    }
    console.log(
      "Private visit links retained two nurse replies after removal, dose corrections and treatment details",
    );
  }
}

export async function reviewQuestion(page, helper, question) {
  const home = fixtureOrigin + "/cases/mei";
  await page.goto(home);
  await page.getByText("Prepare for this visit").click();
  const inBrief = page.getByRole("link", { name: question, exact: true });
  const original = await inBrief.getAttribute("href");
  await inBrief.click();
  const row = page.locator("article:target");
  await row.getByText("Share this question", { exact: true }).click();
  const send = row.getByRole("button", { name: "Post question" });
  const reader = row.getByRole("checkbox", { name: /Lin/ });
  const approved = row.getByLabel(/I checked this question/);
  assert(await send.isDisabled());
  await reader.check();
  await approved.check();
  await reader.uncheck();
  assert(await send.isDisabled());
  await reader.check();
  assert(!(await approved.isChecked()));
  await approved.check();
  await page.setViewportSize({ width: 375, height: 900 });
  await check(page);
  if (
    process.env.POLARIS_V2_REHEARSAL &&
    process.env.V2_OWNED_REHEARSAL === process.env.POLARIS_V2_REHEARSAL
  )
    await row.screenshot({ path: "test-results/care-space-question.png" });
  assert.equal(await helper.getByText(question, { exact: true }).count(), 0);
  await send.click();
  await row
    .getByRole("link", { name: /View question in Circle.*Lin/ })
    .waitFor();
  await helper.getByText(question, { exact: true }).waitFor();
  assert(!(await helper.content()).includes(original.split("entry-")[1]));
  await row.getByRole("button", { name: "Mark as asked" }).click();
  const again = page
    .getByRole("article")
    .filter({ hasText: question })
    .getByRole("button", { name: "Ask again" });
  await again.waitFor();
  await page.goto(home);
  await page.getByText("Prepare for this visit").click();
  assert.equal(await inBrief.count(), 0);
  await page.goto(home + "/plan");
  await again.click();
  await page
    .getByText("Added back to visit preparation", { exact: true })
    .waitFor();
  await page.goto(home);
  await page.getByText("Prepare for this visit").click();
  assert.notEqual(await inBrief.getAttribute("href"), original);
  await helper.reload();
  assert.equal(await helper.getByText(question, { exact: true }).count(), 1);
  await page.setViewportSize({ width: 1280, height: 900 });
  console.log(
    "Question review, Circle copy, private retirement and reopening passed",
  );
}
