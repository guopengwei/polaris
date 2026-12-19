import assert from "node:assert/strict";
import { chromium } from "@playwright/test";
import { check } from "./check-page.mjs";
import { fixtureOrigin } from "./local-state.mjs";

const browser = await chromium.launch({
  executablePath: process.env.BROWSER_BIN,
});
const matrix = [
  [375, "en", 100],
  [375, "en", 200],
  [375, "zh", 200],
  [375, "ar", 200],
  [768, "zh", 100],
  [768, "ar", 200],
  [1024, "ar", 200],
  [1440, "en", 100],
];
const tabs = [
  "",
  "/plan",
  "/timeline",
  "/labs",
  "/circle",
  "/records",
  "/insights",
];
let count = 0;
async function checkKeyboard(page, home, path, profile) {
  await page.keyboard.press("Tab");
  await page.locator("a.skip:focus").waitFor();
  await page.keyboard.press("Enter");
  await page.locator("main:focus").waitFor();
  assert((await page.locator("h1").innerText()).includes(profile));
  assert.equal(
    await page.locator('nav [aria-current="page"]').getAttribute("href"),
    path,
  );
  for (const target of [
    "/inbox",
    "/settings",
    "refresh",
    ...tabs.map((tab) => home + tab),
  ]) {
    await page.keyboard.press("Tab");
    const current = await page.evaluate(() => {
      const element = document.activeElement;
      const box = element.getBoundingClientRect();
      const style = getComputedStyle(element);
      const width = Number.parseFloat(style.outlineWidth);
      const margin = width + Number.parseFloat(style.outlineOffset);
      return {
        target: element.matches(".sync button[aria-label]")
          ? "refresh"
          : element.getAttribute("href"),
        visible:
          width > 0 && box.top >= margin && box.bottom + margin <= innerHeight,
      };
    });
    assert.deepEqual(current, { target, visible: true });
  }
}
async function exercise(width, language, scale, populated = false) {
  const context = await browser.newContext({
    viewport: { width, height: 900 },
    reducedMotion: "reduce",
    colorScheme: language === "ar" ? "dark" : "light",
  });
  try {
    await context.addCookies([
      { name: "polaris_v2_lang", value: language, url: fixtureOrigin },
    ]);
    const page = await context.newPage();
    page.setDefaultTimeout(15000);
    async function inspect() {
      await page.getByRole("heading", { level: 1 }).first().waitFor();
      assert.equal(new URL(page.url()).origin, fixtureOrigin);
      const display = await page.evaluate(
        ({ scale, populated }) => {
          const root = document.documentElement;
          const original = Number.parseFloat(getComputedStyle(root).fontSize);
          root.style.fontSize = `${scale}%`;
          if (populated) {
            for (const details of document.querySelectorAll("details"))
              details.open = true;
          }
          return {
            lang: root.lang,
            dir: root.dir,
            ratio:
              Number.parseFloat(getComputedStyle(root).fontSize) / original,
          };
        },
        { scale, populated },
      );
      assert.deepEqual(display, {
        lang: language,
        dir: language === "ar" ? "rtl" : "ltr",
        ratio: scale / 100,
      });
      await check(page);
      count++;
    }
    await page.goto(fixtureOrigin);
    if (!populated) await inspect();
    const profile = populated ? "Mei" : "Ari";
    const home = `/cases/${profile.toLowerCase()}`;
    await page.getByText(profile, { exact: true }).click();
    await page.waitForURL(fixtureOrigin + home);
    const paths = tabs.map((tab) => home + tab);
    if (!populated) paths.push("/inbox", "/settings");
    for (const path of paths) {
      const response = await page.goto(fixtureOrigin + path);
      assert.equal(response.status(), 200);
      assert.equal(new URL(page.url()).pathname, path);
      if (populated && path.endsWith("/records"))
        await page.locator("blockquote.source-text").first().waitFor();
      await inspect();
      if (width === 375 && scale === 200 && path.startsWith(home)) {
        await checkKeyboard(page, home, path, profile);
      }
    }
    console.log(
      "Passed",
      width,
      language,
      scale,
      populated ? "populated" : "basic",
    );
  } finally {
    await context.close();
  }
}
try {
  for (const row of matrix) await exercise(...row);
  if (process.argv.includes("--populated"))
    for (const language of ["en", "zh", "ar"])
      await exercise(375, language, 200, true);
  console.log("Checked screens", count);
} finally {
  await browser.close();
}
