import assert from "node:assert/strict";
import { check } from "./check-page.mjs";
import { fixtureOrigin as base } from "./local-state.mjs";

const insights = base + "/cases/mei/insights";
const records = base + "/cases/mei/records";
const compare = (page) =>
  page.locator("details").filter({
    has: page.locator("summary").filter({
      hasText: /Compare guide versions|对比指南版本|مقارنة إصدارات الدليل/,
    }),
  });

async function share(page) {
  await page.getByText("Review a copy for Uma").click();
  const send = page.getByRole("button", {
    name: "Share this version with Uma",
  });
  assert(await send.isDisabled());
  await page.getByLabel("I checked all excerpts in this copy for Uma").check();
  await send.click();
  await page.getByText("Copy shared with Uma").waitFor();
}

async function inspect(page, links, target) {
  const panel = compare(page);
  if (!(await panel.evaluate((el) => el.open)))
    await panel.locator("summary").press("Enter");
  await panel.getByText("Only in this version", { exact: true }).waitFor();
  assert.equal(
    await panel.getByText("In both versions", { exact: true }).count(),
    2,
  );
  assert.deepEqual(
    await panel
      .locator("a:has(time)")
      .evaluateAll((nodes) => nodes.map((n) => n.getAttribute("href"))),
    links,
  );
  assert.equal(await panel.locator(`a[href*="#${target}-"]`).count(), 3);
  assert.equal(await panel.locator("select option:checked").count(), 2);
  await check(page);
}

async function slowOpen(page) {
  const scripts = Promise.withResolvers();
  await page.route("**/assets/*.js", async (route) => {
    await scripts.promise;
    await route.continue();
  });
  const panel = compare(page);
  const load = page.reload({ waitUntil: "commit" });
  try {
    await load;
    await panel.locator("summary").press("Enter");
    assert(await panel.evaluate((el) => el.open));
    assert(await page.locator("header select").isDisabled());
    assert.equal(await panel.locator("article").count(), 0);
  } finally {
    scripts.resolve();
    await page.waitForLoadState("load");
    await page.unroute("**/assets/*.js");
  }
  await panel.locator("article").nth(2).waitFor();
  console.log("Comparison opened before client scripts arrived");
}

async function capture(page, lang, width, scale) {
  await page.setViewportSize({ width, height: 900 });
  await page.emulateMedia({ colorScheme: lang === "ar" ? "dark" : "light" });
  await page.locator("header select").selectOption(lang);
  await page.locator(`html[lang="${lang}"]`).waitFor();
  const panel = compare(page);
  await panel.evaluate((el, size) => {
    document.documentElement.style.fontSize = size + "%";
    el.open = true;
  }, scale);
  await panel.locator("article").nth(2).waitFor();
  await check(page);
  const height = await panel.evaluate(async (el) => {
    await document.fonts.ready;
    return Math.ceil(el.getBoundingClientRect().height) + 100;
  });
  await page.setViewportSize({ width, height: Math.max(900, height) });
  await panel.evaluate((el) => el.scrollIntoView({ block: "center" }));
  await panel.screenshot({
    path: `test-results/care-space-guide-comparison-${lang}.png`,
  });
}

export async function compareGuides(
  page,
  physician,
  { quote, later, exact, translated, addition },
) {
  await physician.goto(insights);
  const empty = physician.getByText("No guides shared with you.");
  await empty.waitFor();
  const get = (path) => physician.request.get(base + path);
  assert.equal((await get(exact)).status(), 404);
  const latest = await page
    .locator("section")
    .filter({ hasText: later })
    .last()
    .locator('a[href*="/insights/"]')
    .getAttribute("href");
  assert(latest && latest !== exact);
  await inspect(page, [exact, latest], "decision");
  await page.goto(base + exact);
  const attempts = [];
  const actions = "**/api/cases/mei/actions";
  await page.route(
    actions,
    async (route) => {
      attempts.push(route.request().postDataJSON());
      if (attempts.length === 1) {
        assert((await route.fetch()).ok());
        await route.abort();
      } else await route.continue();
    },
    { times: 2 },
  );
  await share(page);
  await page.getByText("Guide copy shared", { exact: true }).waitFor();
  assert.equal(attempts.length, 2);
  assert.deepEqual(attempts[0], attempts[1]);
  const earlier = physician.getByText(quote, { exact: true });
  await earlier.waitFor();
  assert.equal(await compare(physician).count(), 0);
  const body = await (await get(exact)).text();
  assert(
    body.includes(quote) && !body.includes(later) && !body.includes(translated),
  );
  await page.goto(records);
  await addition
    .getByRole("button", { name: "Share original and excerpt with Uma" })
    .click();
  await addition.getByText("Shared with Uma", { exact: true }).waitFor();
  assert.equal((await get(latest)).status(), 404);
  assert(
    !(await (await physician.request.get(insights)).text()).includes(later),
  );
  await page.goto(base + latest);
  await share(page);
  await compare(physician).waitFor();
  await inspect(physician, [exact, latest], "work");
  await slowOpen(physician);
  for (const opts of [
    ["zh", 375, 200],
    ["ar", 375, 200],
    ["en", 1440, 100],
  ])
    await capture(physician, ...opts);
  await physician.setViewportSize({ width: 1024, height: 900 });
  const loaded = await physician.evaluate(() => performance.timeOrigin);
  await page.goto(base + exact);
  await page.getByText("Stop sharing this copy").click();
  await page.getByRole("button", { name: "Confirm stop for Uma" }).click();
  await compare(physician).waitFor({ state: "detached" });
  assert.equal((await get(exact)).status(), 404);
  assert((await get(latest)).ok());
  await share(page);
  await compare(physician).waitFor();
  await inspect(physician, [exact, latest], "work");
  await page.goto(records);
  await addition.getByText("Stop sharing this source with Uma").click();
  await addition.getByRole("button", { name: "Confirm stop sharing" }).click();
  await compare(physician).waitFor({ state: "detached" });
  await earlier.waitFor();
  assert.equal(await physician.getByText(later, { exact: true }).count(), 0);
  assert.equal((await get(latest)).status(), 404);
  assert((await get(exact)).ok());
  assert.equal(await physician.evaluate(() => performance.timeOrigin), loaded);
  await physician.goto(records);
  console.log(
    "Patient-reviewed guide copies, lost reply, multilingual comparison, independent and source stops passed",
  );
}
