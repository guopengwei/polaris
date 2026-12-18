import assert from "node:assert/strict";
import { check } from "./check-page.mjs";

// Exercise two independent assignments to the same person. Only the
// patient's copy keeps both replies after a stop and a new share.
export async function verifyPhysicianReplies(page, physician, record, first) {
  const next = "Repeat review " + crypto.randomUUID().slice(0, 6);
  const download = physician.waitForEvent("download");
  await physician.getByText("Inspect original").click();
  assert.equal(await (await download).failure(), null);
  await physician.getByLabel(/I inspected/).check();
  await physician.getByLabel(/Reviewed reply/).fill(next);
  await physician.getByText("Attest and share reply").click();
  const current = record.getByRole("region", { name: "Physician replies" });
  await current.getByText(next).waitFor();
  await physician.getByText(next, { exact: true }).waitFor();
  assert(!(await physician.content()).includes(first));
  const expected = [next, first];
  assert.deepEqual(
    await current.locator("article p").allTextContents(),
    expected,
  );
  assert.deepEqual(await current.locator("article bdi").allTextContents(), [
    "Uma",
    "Uma",
  ]);
  assert.equal(await current.locator("article time[datetime]").count(), 2);
  await current.getByText("Source revision 2").waitFor();
  await page.setViewportSize({ width: 375, height: 900 });
  for (const [lang, name] of [
    ["zh", "医生回复"],
    ["ar", "ردود الأطباء"],
    ["en", "Physician replies"],
  ]) {
    await page.locator("header select:enabled").selectOption(lang);
    await page
      .locator('html[lang="' + lang + '"] header select:enabled')
      .waitFor();
    const region = record.getByRole("region", { name });
    await region.getByText(next).waitFor();
    assert.deepEqual(
      await region.locator("article p").allTextContents(),
      expected,
    );
    await page.evaluate(
      (scale) => {
        document.documentElement.style.fontSize = scale;
      },
      lang === "en" ? "100%" : "200%",
    );
    await check(page);
    const height = await region.evaluate(async (element) => {
      await document.fonts.ready;
      return Math.ceil(element.getBoundingClientRect().height) + 80;
    });
    await page.setViewportSize({ width: 375, height: Math.max(height, 900) });
    for (const time of await region.locator("article time").all()) {
      const intact = await time.evaluate((element) => {
        const node = element.querySelector("span")?.firstChild;
        if (!node) return false;
        const range = document.createRange();
        range.selectNodeContents(node);
        return range.getClientRects().length === 1;
      });
      assert(intact, "Keep each physician reply date together");
    }
    await region.evaluate((element) =>
      element.scrollIntoView({ block: "center" }),
    );
    if (process.env.POLARIS_V2_REHEARSAL)
      await region.screenshot({
        path: "test-results/care-space-replies-" + lang + ".png",
      });
  }
  await page.setViewportSize({ width: 1280, height: 900 });
  return async () => {
    assert.equal(await current.count(), 0);
    assert(!(await record.getByText(next).isVisible()));
    const history = record.getByText("Review history", { exact: true });
    await history.press("Enter");
    const earlier = record.getByRole("region", {
      name: "Replies to an earlier version",
    });
    await earlier.getByText("Source revision 2").waitFor();
    assert.deepEqual(
      await earlier.locator("article p").allTextContents(),
      expected,
    );
    await check(page);
    await history.press("Enter");
    console.log(
      "Two physician replies stayed with the exact reviewed excerpt in three languages and moved to private history after withdrawal",
    );
  };
}
