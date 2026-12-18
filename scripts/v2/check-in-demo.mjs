import assert from "node:assert/strict";
import { check } from "./check-page.mjs";
import { mockDictation } from "./companion-demo.mjs";
import { fixtureOrigin as base } from "./local-state.mjs";
import { viewHeaders } from "./session-demo.mjs";

const actions = base + "/api/cases/mei/actions";
const receipt = base + "/api/cases/mei/check-in-receipt";

export async function verifyInterruptedCheckIn(mei, lin, live, capture) {
  const note = "Sample lost reply " + crypto.randomUUID().slice(0, 8);
  const storage = () =>
    mei.evaluate(() => Object.fromEntries(Object.entries(sessionStorage)));
  const baseline = await storage();
  const attempts = [];
  const lookups = [];
  const log = mei.getByLabel("Symptom log");
  const confirmed = mei.getByRole("link", { name: "View saved check-in" });
  const pending = mei.getByRole("button", { name: "Check save status" });
  async function intercept(route) {
    attempts.push(route.request().postDataJSON());
    if (attempts.length > 1) return route.continue();
    if (live) {
      const saved = await route.fetch();
      assert.equal(saved.status(), 200);
    }
    await route.abort();
  }
  async function inspect(route) {
    lookups.push(route.request().postDataJSON());
    if (live && lookups.length === 1) return route.abort();
    await route.continue();
  }
  await mei.route(actions, intercept);
  await mei.route(receipt, inspect);
  await log.fill(note);
  await mei.getByLabel("I need urgent help").check();
  await mei.getByRole("button", { name: "Save privately" }).click();
  await pending.waitFor();
  assert.equal(attempts.length, 1);
  const { key } = attempts[0];
  assert.deepEqual(lookups, [{ key }]);
  const current = await storage();
  assert(!JSON.stringify(current).includes(note));
  const stored = Object.entries(current).filter(
    ([id, value]) => baseline[id] !== value,
  );
  assert.equal(stored.length, 1);
  assert.match(stored[0][0], /^[a-f0-9]{64}$/);
  assert.equal(stored[0][1], key);
  assert(!(await mei.content()).includes(key));
  assert.equal(await log.inputValue(), note);
  await mei
    .getByText(/Don’t wait for a reply here/)
    .first()
    .waitFor();
  await check(mei);
  if (live) {
    await capture(mei, "uncertain");
    await mei.reload();
  } else {
    await pending.click();
    await pending.waitFor();
    assert.equal(attempts.length, 1);
    await mei.getByRole("button", { name: "Retry same entry" }).click();
  }
  await confirmed.waitFor();
  await mei.unroute(actions, intercept);
  await mei.unroute(receipt, inspect);
  assert.deepEqual(lookups, [{ key }, { key }]);
  assert.equal(attempts.length, live ? 1 : 2);
  if (!live) assert.deepEqual(attempts[0], attempts[1]);
  const after = await storage();
  assert(!Object.hasOwn(after, stored[0][0]));
  assert(!JSON.stringify(after).includes(note));
  assert.equal(await log.inputValue(), "");
  const saved = await mei.request.post(receipt, {
    headers: await viewHeaders(mei),
    data: { key },
  });
  assert.equal(saved.status(), 200);
  assert.match(saved.headers()["cache-control"], /no-store/);
  const id = (await confirmed.getAttribute("href")).slice("#checkin-".length);
  assert.deepEqual(await saved.json(), { id, shared: false });
  assert.equal(
    await mei.getByRole("article").filter({ hasText: note }).count(),
    1,
  );
  const denied = await lin.request.post(receipt, {
    headers: await viewHeaders(lin),
    data: { key },
  });
  assert.equal(denied.status(), 404);
  assert.equal(await denied.text(), "");
  await lin.reload();
  assert(!(await lin.content()).includes(note));
  console.log(
    live
      ? "Lost check-in response and unavailable status survived reload without another write"
      : "Missing check-in status and explicit retry preserved the original key and audience",
  );
}

export async function loseTeamResponse(page) {
  // Keep interception installed through reconciliation. Verify that the
  // browser queried the exact committed write, including during live refresh.
  let key;
  let committed;
  let writes = 0;
  async function interrupt(route) {
    writes++;
    const body = route.request().postDataJSON();
    assert(body.input.teamCredential && body.input.backupCredential);
    assert.equal(body.input.text, "Synthetic review");
    assert.deepEqual(body.input.voice, { consent: body.key, reviewed: true });
    key = body.key;
    const result = await route.fetch();
    assert.equal(result.status(), 200);
    committed = (await result.json()).id;
    await route.abort();
  }
  await page.route(actions, interrupt);
  try {
    const [response] = await Promise.all([
      page.waitForResponse(receipt),
      page.getByRole("button", { name: "Share for drill" }).click(),
    ]);
    assert.equal(writes, 1);
    assert.equal(response.status(), 200);
    assert.deepEqual(response.request().postDataJSON(), { key });
    const status = await response.json();
    assert.equal(status.id, committed);
    assert.equal(status.shared, true);
    assert.deepEqual(Object.keys(status).sort(), ["id", "shared"]);
    console.log(
      "Lost team check-in response matched the original shared safety receipt",
    );
  } catch (error) {
    console.error("Shared receipt drill failed", {
      writes,
      committed: !!committed,
      pending: await page
        .getByRole("button", { name: "Check save status" })
        .count(),
    });
    throw error;
  } finally {
    await page.unroute(actions, interrupt);
  }
}

// No microphone is opened. Feed the browser fixture a late result, a
// deliberately wrong number and a local urgency phrase before correction.
export async function dictateCheckIn(page, capture) {
  const panel = page.locator("#today-check-in");
  const log = panel.getByLabel("Symptom log");
  const who = panel.getByLabel("Visible to");
  const consent = panel.getByLabel(/Allow one on-device/);
  const review = panel.getByLabel(/I checked the words/);
  const submit = panel.getByRole("button", { name: "Share for drill" });
  const speak = panel.getByRole("button", { name: "Dictate", exact: true });
  await panel.getByText("Dictate a check-in", { exact: true }).click();
  assert(await speak.isDisabled());
  const inputs = [];
  const watch = (request) => {
    if (request.url() === actions && request.method() === "POST")
      inputs.push(request.postDataJSON().input);
  };
  page.on("request", watch);
  const begin = async (mode) => {
    await page.evaluate((m) => {
      window.speechFixture = m;
      window.pendingSpeech = null;
    }, mode);
    await consent.check();
    await speak.click();
  };
  await log.fill("Typed first");
  // A recorded permission with a lost response must never open the mic.
  await page.route(
    actions,
    async (route) => {
      assert.equal((await route.fetch()).status(), 200);
      await route.abort();
    },
    { times: 1 },
  );
  await begin("delayed");
  await panel.getByText(/Dictation unavailable/).waitFor();
  assert.equal(await page.evaluate(() => window.pendingSpeech), null);
  assert.equal(await log.inputValue(), "Typed first");
  await begin("denied");
  await panel.getByText(/Dictation unavailable/).waitFor();
  assert.equal(await log.inputValue(), "Typed first");
  assert(!(await consent.isChecked()));
  await begin("delayed");
  await page.waitForFunction(() => !!window.pendingSpeech);
  await log.fill("Manual correction");
  await page.evaluate(() => {
    if (!window.pendingSpeech.aborted) throw new Error("Still listening");
    window.pendingSpeech.onresult({ results: [[{ transcript: "Late text" }]] });
  });
  assert.equal(await log.inputValue(), "Manual correction");
  await log.fill("");
  await who.selectOption({ label: "Nora · Nurse drill" });
  await begin("delayed");
  await page.waitForFunction(() => !!window.pendingSpeech);
  await page.evaluate(() =>
    window.pendingSpeech.onresult({
      results: [[{ transcript: "I cannot breathe. Sample 35 mL" }]],
    }),
  );
  await panel
    .getByRole("alert")
    .filter({ hasText: /This may be an emergency/ })
    .waitFor();
  assert.equal(await who.inputValue(), "");
  assert(
    await panel.getByRole("button", { name: "Save privately" }).isDisabled(),
  );
  assert(!(await consent.isChecked()));
  await review.check();
  await log.fill("Synthetic review");
  assert(!(await review.isChecked()));
  await review.check();
  await panel.getByLabel("I need urgent help").check();
  assert(!(await review.isChecked()));
  await review.check();
  await who.selectOption({ label: "Nora · Nurse drill" });
  assert(!(await review.isChecked()));
  await review.check();
  await panel.getByLabel(/Also allow a handoff/).selectOption({ label: "Kai" });
  assert(!(await review.isChecked()));
  assert(await submit.isDisabled());
  await review.check();
  assert(!(await submit.isDisabled()));
  assert.equal(inputs.length, 4);
  for (const input of inputs)
    assert.deepEqual(input, {
      kind: "dictation",
      consent: true,
      policy: "device-only-v1",
      purpose: "checkin",
    });
  page.off("request", watch);
  assert(
    !(await page.evaluate(() => JSON.stringify(sessionStorage))).includes(
      "35 mL",
    ),
  );
  await check(page);
  await capture(page, "voice-check-in");
  console.log(
    "Check-in denial, late dictation, urgent guidance and recipient reconfirmation passed",
  );
}

export async function checkDictationLanguages(browser, mei, staffed = true) {
  // Keep language cookies and unsent drafts separate from the handoff tab.
  for (const [language, speech, words] of [
    ["zh", "zh-CN", "示例 3.50 mL"],
    ["ar", "ar-SA", "مثال 3.50 mL"],
  ]) {
    const context = await browser.newContext({
      storageState: await mei.context().storageState(),
      viewport: { width: 375, height: 900 },
      reducedMotion: "reduce",
      colorScheme: language === "ar" ? "dark" : "light",
    });
    try {
      await context.addCookies([
        { name: "polaris_v2_lang", value: language, url: base },
      ]);
      const page = await context.newPage();
      page.setDefaultTimeout(15000);
      await mockDictation(page);
      const writes = [];
      page.on("request", (r) => {
        if (r.url() === actions && r.method() === "POST")
          writes.push(r.postDataJSON().input);
      });
      await page.goto(base + "/cases/mei");
      const panel = page.locator("#today-check-in");
      const log = panel.locator("textarea");
      await log.fill("");
      const controls = panel.locator("details").first();
      await controls.locator("summary").click();
      await page.evaluate(() => {
        document.documentElement.style.fontSize = "200%";
        window.speechFixture = "delayed";
      });
      await controls.getByRole("checkbox").check();
      await controls.getByRole("button").click();
      await page.waitForFunction(() => !!window.pendingSpeech);
      assert.equal(
        await page.evaluate(() => window.pendingSpeech.lang),
        speech,
      );
      await page.evaluate(
        (transcript) =>
          window.pendingSpeech.onresult({ results: [[{ transcript }]] }),
        words,
      );
      const review = panel.getByRole("checkbox", {
        name: /我已核对文字|راجعت الكلمات/,
      });
      await review.waitFor();
      assert.equal(await log.inputValue(), words);
      const audience = panel.getByRole("combobox");
      if (staffed) assert.equal(await audience.first().inputValue(), "");
      else assert.equal(await audience.count(), 0);
      assert(await panel.locator('button[type="submit"]').isDisabled());
      await check(page);
      // Preserve the 375 px layout and fit the whole enlarged panel after
      // the mobile accessibility checks. Wait for mixed-script fonts first.
      await page.evaluate(() => document.fonts.ready.then(() => true));
      const height = await panel.evaluate((el) => el.scrollHeight + 80);
      await page.setViewportSize({ width: 375, height });
      await panel.evaluate((el) =>
        el.scrollIntoView({ block: "center", behavior: "instant" }),
      );
      const box = await panel.boundingBox();
      assert(box && box.y >= 0 && box.y + box.height <= height);
      await panel.screenshot({
        path: "test-results/care-space-voice-" + language + ".png",
      });
      await page.reload();
      assert.equal(await log.inputValue(), "");
      assert(!(await page.content()).includes(words));
      assert.deepEqual(writes, [
        {
          kind: "dictation",
          consent: true,
          policy: "device-only-v1",
          purpose: "checkin",
        },
      ]);
    } finally {
      await context.close();
    }
  }
  console.log(
    "Unsent Chinese and Arabic voice corrections passed at 375 px and 200%",
  );
}
