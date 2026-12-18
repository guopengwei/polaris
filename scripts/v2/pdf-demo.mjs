import assert from "node:assert/strict";
import { chromium } from "@playwright/test";
import { check } from "./check-page.mjs";
import { fixtureOrigin } from "./local-state.mjs";
import { photos } from "./photo-demo.mjs";
import { pdf } from "./sample-pdf.mjs";

const browser = await chromium.launch({
  executablePath: process.env.BROWSER_BIN,
});
try {
  const context = await browser.newContext({
    viewport: { width: 375, height: 900 },
    reducedMotion: "reduce",
  });
  const page = await context.newPage();
  page.setDefaultTimeout(15000);
  await page.goto(fixtureOrigin);
  await page.getByText("Mei", { exact: true }).click();
  await page.goto(fixtureOrigin + "/cases/mei/records");
  const text =
    "Report date 2026-11-09. Hemoglobin 9.8 g/dL. No evidence of malignancy.";
  const stream = "BT /F1 10 Tf 40 700 Td (" + text + ") Tj ET";
  async function upload(other, supported) {
    const bytes = Buffer.from(pdf([stream, other]));
    const pdfs = page.getByRole("link", {
      name: /Download original · application\/pdf/,
    });
    const before = await pdfs.count();
    await page.getByLabel("Sample file").setInputFiles({
      name: "fixture.pdf",
      mimeType: "application/pdf",
      buffer: bytes,
    });
    await page.getByRole("button", { name: "Upload", exact: true }).click();
    await pdfs.nth(before).waitFor();
    // The report-date sort can move the newest upload below older reports.
    await page
      .getByRole("combobox", { name: "Sort by" })
      .selectOption("upload");
    const record = page.locator("section").filter({ has: pdfs }).first();
    await record
      .getByRole("heading", {
        name: supported ? "Ready" : "Original only",
      })
      .waitFor();
    const original = await pdfs.first().getAttribute("href");
    assert.deepEqual(
      await (await page.request.get(fixtureOrigin + original)).body(),
      bytes,
    );
    if (supported) {
      const excerpt = await record.getByRole("blockquote").innerText();
      assert(excerpt.includes(text) && excerpt.includes("Page 2:"));
      assert.equal(
        await record.getByLabel("Report date").inputValue(),
        "2026-11-09",
      );
      assert.equal(await record.getByLabel("Exact excerpt").inputValue(), "");
    } else {
      assert.equal(await record.getByRole("blockquote").count(), 0);
    }
  }
  await upload(stream, true);
  await upload("10 10 20 20 re f", false);
  await page.evaluate(() => {
    document.documentElement.style.fontSize = "200%";
  });
  await check(page);
  const region = page.getByRole("blockquote").filter({ hasText: text });
  assert(
    await region.evaluate(
      (element) => element.scrollHeight > element.clientHeight,
    ),
  );
  assert(
    await region.evaluate((el) => {
      const form = el.closest("form");
      return (
        form &&
        form.scrollWidth <= form.clientWidth &&
        el.scrollWidth <= el.clientWidth
      );
    }),
  );
  await region.focus();
  await page.keyboard.press("Shift+Tab");
  await page.keyboard.press("Tab");
  assert(await region.evaluate((el) => document.activeElement === el));
  await page.keyboard.press("PageDown");
  await page.waitForFunction(() => document.activeElement?.scrollTop > 0);
  console.log(
    "Keyboard scrolling on populated Records at 375 px and 200% passed",
  );
  console.log(
    "Native PDF review, mixed-page exclusion and exact original downloads passed",
  );
  await photos(page);
} finally {
  await browser.close();
}
