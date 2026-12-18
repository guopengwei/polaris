import assert from "node:assert/strict";
import { check } from "./check-page.mjs";
import { fixtureOrigin as base } from "./local-state.mjs";

async function start(page, mode) {
  await page.evaluate((mode) => {
    window.speechFixture = mode;
  }, mode);
  await page.getByLabel(/Allow one on-device/).check();
  await page.getByRole("button", { name: "Dictate" }).click();
}

export async function interruptDictation(page) {
  const recall = page.getByLabel("Visit recall");
  await recall.fill("Keep this sentence");
  await start(page, "ended");
  await page.getByText(/Dictation unavailable/).waitFor();
  assert.equal(await recall.inputValue(), "Keep this sentence");
  await start(page, "delayed");
  await page.waitForFunction(() => !!window.pendingSpeech);
  await recall.fill("My correction");
  await page.evaluate(() => {
    if (!window.pendingSpeech.aborted)
      throw new Error("Dictation still active");
    window.pendingSpeech.onresult({
      results: [[{ transcript: "Stale transcript" }]],
    });
  });
  assert.equal(await recall.inputValue(), "My correction");
  assert(!(await page.getByLabel(/Allow one on-device/).isChecked()));
  assert(!(await page.getByLabel(/I checked the wording/).isChecked()));
  await recall.fill("");
  console.log(
    "Recognition ended without text and late speech after typing passed",
  );
}

export async function reviewCopy(page, helper, privateText) {
  await helper.goto(base + "/cases/mei/circle");
  await page.goto(base + "/cases/mei/plan");
  const section = page
    .locator("section")
    .filter({ has: page.getByRole("heading", { name: "Visit companion" }) })
    .last();
  const recall = section.getByLabel("Visit recall");
  const review = section.getByLabel(/I checked the wording/);
  const post = section.getByRole("button", { name: "Post reviewed copy" });
  const approved = section.getByLabel(/I checked the recipients/);
  const recipient = section.getByRole("checkbox", { name: "Lin", exact: true });
  const preview = async () => {
    await review.check();
    await section.getByRole("button", { name: "Preview draft" }).click();
    await section.getByText("Share a reviewed copy in Circle").click();
    assert(await post.isDisabled());
    await recipient.check();
    assert(!(await approved.isChecked()));
    await approved.check();
  };
  await start(page, "sample");
  await page.waitForFunction(() =>
    [...document.querySelectorAll("textarea")].some(
      (t) => t.value === "Check 35 mL at 5 pm",
    ),
  );
  await preview();
  const corrected = "Check 3.50 mL at 3 pm " + crypto.randomUUID().slice(0, 8);
  await recall.fill(corrected);
  assert(!(await review.isChecked()));
  assert.equal(await post.count(), 0);
  await preview();
  await recipient.uncheck();
  assert(!(await approved.isChecked()));
  assert(await post.isDisabled());
  await recipient.check();
  await approved.check();
  await page.setViewportSize({ width: 375, height: 900 });
  await check(page);
  if (process.env.POLARIS_V2_REHEARSAL)
    await section.screenshot({ path: "test-results/care-space-draft.png" });
  await page.setViewportSize({ width: 1280, height: 900 });
  assert(!(await helper.content()).includes(corrected));
  const receipts = [];
  const route = "**/api/cases/mei/actions";
  const intercept = async (r) => {
    const body = r.request().postDataJSON();
    if (body.input?.kind !== "shareDraft") return r.continue();
    const result = await r.fetch();
    assert.equal(result.status(), 200);
    receipts.push({ body, id: (await result.json()).id });
    if (receipts.length === 1) return r.abort();
    return r.fulfill({ response: result });
  };
  await page.route(route, intercept);
  try {
    await post.click();
    await page.getByText("Copy shared in Circle", { exact: true }).waitFor();
  } finally {
    await page.unroute(route, intercept);
  }
  assert.equal(receipts.length, 2);
  assert.deepEqual(receipts[0], receipts[1]);
  const input = receipts[0].body.input;
  assert.equal(input.text, corrected);
  assert(input.reviewed && input.confirmed && input.recipients.length === 1);
  await helper.getByText(corrected, { exact: true }).waitFor();
  await helper.reload();
  assert.equal(await helper.getByText(corrected, { exact: true }).count(), 1);
  for (const hidden of [privateText, "Check 35 mL at 5 pm", "shareDraft"])
    assert(!(await helper.content()).includes(hidden));
  await page.reload();
  assert(!(await page.content()).includes(privateText));
  assert.equal(
    await page.getByText("Private companion history", { exact: true }).count(),
    0,
  );
  assert.equal(
    await page.getByRole("article").filter({ hasText: corrected }).count(),
    0,
  );
  console.log(
    "Corrected voice copy, recipient reconfirmation, live scoped delivery and lost receipt passed",
  );
}

export async function mockDictation(page) {
  await page.addInitScript(() => {
    let attempt = 0;
    window.SpeechRecognition = class {
      processLocally = false;
      static async available() {
        return "available";
      }
      start() {
        if (!this.processLocally)
          throw new Error("Remote recognition forbidden");
        if (window.speechFixture === "ended") this.onend();
        else if (window.speechFixture === "delayed")
          window.pendingSpeech = this;
        else if (window.speechFixture === "sample")
          this.onresult({ results: [[{ transcript: "Check 35 mL at 5 pm" }]] });
        else if (attempt++ === 0) this.onerror();
        else this.onresult({ results: [[{ transcript: "Call at 5 pm" }]] });
      }
      abort() {
        this.aborted = true;
      }
    };
  });
}

// Keep the simulated clock and offline check out of subsequent visit tests.
export async function exerciseStops(browser, patientContext) {
  const context = await browser.newContext({
    storageState: await patientContext.storageState(),
  });
  try {
    const page = await context.newPage();
    page.setDefaultTimeout(10000);
    await page.clock.install();
    await mockDictation(page);
    await page.goto(base + "/cases/mei/plan");
    const recall = page.getByLabel("Visit recall");
    await recall.fill("Sample recall");
    for (const action of ["timeout", "pagehide", "stop"]) {
      await page.evaluate(() => {
        window.pendingSpeech = null;
      });
      await start(page, "delayed");
      await page.waitForFunction(() => !!window.pendingSpeech);
      if (action === "timeout") await page.clock.fastForward(61000);
      if (action === "pagehide")
        await page.evaluate(() => window.dispatchEvent(new Event("pagehide")));
      if (action === "stop")
        await page.getByRole("button", { name: "Stop", exact: true }).click();
      await page.waitForFunction(() => window.pendingSpeech.aborted);
      await page.evaluate(() =>
        window.pendingSpeech.onresult({
          results: [[{ transcript: "Stale speech" }]],
        }),
      );
      assert.equal(await recall.inputValue(), "Sample recall");
      assert(!(await page.getByLabel(/Allow one on-device/).isChecked()));
    }
    await context.setOffline(true);
    await recall.fill("I cannot breathe");
    await page
      .getByRole("alert")
      .filter({ hasText: "This may be an emergency" })
      .waitFor();
    assert(
      await page.getByRole("button", { name: "Preview draft" }).isDisabled(),
    );
    console.log(
      "Timeout, page exit, manual stop, late speech and offline guidance passed",
    );
  } finally {
    await context.close();
  }
}
