import assert from "node:assert/strict";
import { check } from "./check-page.mjs";
import { fixtureOrigin as base } from "./local-state.mjs";

// A hydrated page going offline at rest still runs its local form checks.
// Interrupting an outstanding React Router data request takes a different path.
export async function openToday(page, live) {
  const url = base + "/cases/mei";
  await page.goto(url);
  // Resource Timing belongs to the new document. Ignore cancelled requests
  // from the departing page and wait for the complete, nonempty refresh
  // before taking this loaded form offline.
  if (live) {
    assert.equal(page.url(), url);
    await page.waitForFunction(() =>
      performance
        .getEntriesByType("resource")
        .some(
          (entry) =>
            new URL(entry.name).pathname === "/cases/mei.data" &&
            entry.responseStatus === 200 &&
            entry.decodedBodySize > 0 &&
            entry.responseEnd > 0,
        ),
    );
  }
  await page.locator("header select:enabled").waitFor();
}

export async function interruptRefresh(page) {
  const languages = [
    ["en", "Refresh", /local emergency services/],
    ["zh", "刷新", /当地急救电话/],
    ["ar", "تحديث", /بالطوارئ المحلية/],
  ];
  for (const [lang, refresh, help] of languages) {
    await page
      .context()
      .addCookies([{ name: "polaris_v2_lang", value: lang, url: base }]);
    await openToday(page, false);
    await page.locator("textarea").first().fill("Private unsaved sample");
    await page.route(
      "**/cases/mei.data*",
      (route) => route.abort("internetdisconnected"),
      { times: 1 },
    );
    await page.getByRole("button", { name: refresh, exact: true }).click();
    await page.locator("main h1").filter({ hasNotText: "Mei" }).waitFor();
    await page.getByRole("alert").filter({ hasText: help }).waitFor();
    assert.equal(await page.locator("html").getAttribute("lang"), lang);
    assert.equal(
      await page.locator("html").getAttribute("dir"),
      lang === "ar" ? "rtl" : "ltr",
    );
    await check(page);
    assert.doesNotMatch(
      await page.content(),
      /Private unsaved sample|Mei|care-view/,
    );
  }
  console.log(
    "Interrupted case refresh retained local urgent help in three languages and cleared private content",
  );
}
