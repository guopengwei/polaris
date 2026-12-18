import assert from "node:assert/strict";
import { check } from "./check-page.mjs";
import { fixtureOrigin as base } from "./local-state.mjs";

export async function addCredit(page) {
  const add = page.getByRole("button", { name: "Add one simulated credit" });
  if (
    !process.env.POLARIS_V2_REHEARSAL ||
    process.env.POLARIS_V2_REHEARSAL !== process.env.V2_OWNED_REHEARSAL
  ) {
    if (await add.count()) await add.click();
    return;
  }
  await page.getByText(/100 simulated US cents/).waitFor();
  const attempts = [];
  await page.route(
    "**/settings/fixture-credit",
    async (route) => {
      attempts.push(route.request().postData());
      if (attempts.length === 1) {
        assert.equal((await route.fetch()).status(), 204);
        await route.abort();
      } else await route.continue();
    },
    { times: 2 },
  );
  await add.click();
  await page.getByRole("button", { name: /Create guide/ }).waitFor();
  assert.equal(attempts.length, 2);
  assert(attempts[0] && attempts[0] === attempts[1]);
  await page.getByText(/Simulated credits · 1/).waitFor();
  console.log("Lost payment reply reused the same simulated order");
}

export async function inspectWallet(owner, outcome, privateText) {
  const page = await owner.context().newPage();
  try {
    page.setDefaultTimeout(12000);
    const link = owner.getByRole("link", { name: "Credit history" });
    const url =
      outcome === "empty"
        ? "/settings#billing"
        : await link.getAttribute("href");
    assert.equal(url, "/settings#billing");
    await page.goto(base + url);
    const panel = page.locator("#billing");
    await panel.locator("summary").press("Enter");
    const history = panel.locator("article");
    const wire = await page.content();
    for (const phrase of [
      privateText,
      "pi_fixture_",
      "event:evt_",
      "reserve:",
      "settle:",
    ])
      assert(!wire.includes(phrase));
    if (outcome === "empty") {
      await panel.getByText("No credit activity.").waitFor();
      assert.equal(await history.count(), 0);
      return;
    }
    const returned = outcome === "release";
    await panel
      .getByText(returned ? /Simulated credits · 1/ : /Simulated credits · 0/)
      .waitFor();
    assert.deepEqual(await history.locator("strong").allTextContents(), [
      returned ? "Held credit returned" : "Guide completed using held credit",
      "Credit held for a guide",
      "Simulated credit added",
    ]);
    assert.deepEqual(await history.locator("bdi").allTextContents(), [
      returned ? "+1" : "0",
      "-1",
      "+1",
    ]);
    if (!returned) {
      await page.setViewportSize({ width: 375, height: 920 });
      for (const lang of ["zh", "ar", "en"]) {
        await page.locator("header select").selectOption(lang);
        await page.locator(`html[lang="${lang}"]`).waitFor();
        await page.evaluate(() => {
          document.documentElement.style.fontSize = "200%";
        });
        await panel.locator("summary").press("Enter");
        await history.last().waitFor();
        await check(page);
        assert.deepEqual(await history.locator("bdi").allTextContents(), [
          "0",
          "-1",
          "+1",
        ]);
        const height = await panel.evaluate(
          (el) => Math.ceil(el.getBoundingClientRect().height) + 80,
        );
        await page.setViewportSize({ width: 375, height });
        await panel.evaluate((el) => el.scrollIntoView({ block: "center" }));
        await panel.screenshot({
          path: `test-results/care-space-wallet-${lang}.png`,
        });
      }
    }
    console.log("Wallet history and free retry checked", outcome);
  } finally {
    await page.close();
  }
}
