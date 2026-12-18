import assert from "node:assert/strict";
import { check } from "./check-page.mjs";
import { fixtureOrigin } from "./local-state.mjs";

export async function photos(page) {
  const context = page.context();
  const upload = page.getByRole("button", { name: "Upload", exact: true });
  for (const mimeType of ["image/png", "image/jpeg"]) {
    const image = await page.evaluate((type) => {
      const canvas = document.createElement("canvas");
      canvas.width = 960;
      canvas.height = 1360;
      const ctx = canvas.getContext("2d");
      ctx.fillStyle = "white";
      ctx.fillRect(0, 0, 960, 1360);
      ctx.fillStyle = "#193532";
      ctx.font = "48px sans-serif";
      ctx.fillText("Sample record", 70, 120);
      ctx.font = "32px sans-serif";
      ctx.fillText("November 9, 2026", 70, 180);
      ctx.fillText("Page 1 of 1", 70, 1290);
      return canvas.toDataURL(type).split(",")[1];
    }, mimeType);
    const buffer = Buffer.from(image, "base64");
    const links = page.getByRole("link", {
      name: "Download original · " + mimeType,
    });
    const before = await links.count();
    const field = page.getByLabel("Sample file", { exact: true });
    const name = mimeType === "image/png" ? "sample.png" : "sample.jpg";
    await field.setInputFiles({
      name,
      mimeType,
      buffer: buffer.subarray(0, buffer.length - 2),
    });
    await upload.click();
    await page
      .getByText(/Cannot read this image/)
      .last()
      .waitFor();
    assert.equal(await links.count(), before);
    await field.setInputFiles({ name, mimeType, buffer });
    await upload.click();
    await links.nth(before).waitFor();
    const record = page.locator("section").filter({ has: links }).first();
    await record.getByRole("heading", { name: "Original only" }).waitFor();
    assert.equal(await record.getByLabel("Exact excerpt").count(), 0);
    const url = fixtureOrigin + (await links.first().getAttribute("href"));
    const stale = await page.request.post(url, {
      headers: { origin: fixtureOrigin, "X-Care-View": "stale" },
    });
    assert.equal(stale.status(), 412);
    assert.deepEqual(await (await page.request.get(url)).body(), buffer);
    await record.getByRole("button", { name: "View photo" }).click();
    const dialog = page.getByRole("dialog");
    const img = dialog.getByRole("img");
    await img.evaluate((el) => el.decode());
    assert.deepEqual(
      await img.evaluate((el) => [el.naturalWidth, el.naturalHeight]),
      [960, 1360],
    );
    const src = await img.getAttribute("src");
    assert(src.startsWith("blob:"));
    await page.keyboard.press("Escape");
    await dialog.waitFor({ state: "hidden" });
    await page.waitForFunction(() => !document.querySelector("dialog img"));
    assert.equal(
      await page.evaluate(
        (url) =>
          fetch(url).then(
            () => true,
            () => false,
          ),
        src,
      ),
      false,
    );
  }
  for (const [value, name] of [
    ["en", "View photo"],
    ["zh", "查看照片"],
    ["ar", "عرض الصورة"],
  ]) {
    await context.addCookies([
      { name: "polaris_v2_lang", value, url: fixtureOrigin },
    ]);
    await page.emulateMedia({ colorScheme: value === "ar" ? "dark" : "light" });
    await page.reload();
    await page.evaluate(() => {
      document.documentElement.style.fontSize = "200%";
    });
    const view = page.getByRole("button", { name, exact: true }).first();
    await view.click();
    const dialog = page.getByRole("dialog");
    await dialog.getByRole("img").evaluate((img) => img.decode());
    const select = dialog.getByRole("combobox");
    await select.selectOption("4");
    await select.focus();
    await page.keyboard.press("Tab");
    const region = dialog.getByRole("region");
    assert(
      await region.evaluate(
        (el) =>
          document.activeElement === el && el.scrollWidth > el.clientWidth,
      ),
    );
    await page.keyboard.press("PageDown");
    await page.waitForFunction(() => document.activeElement?.scrollTop > 0);
    await check(page);
    assert(await dialog.evaluate((el) => el.scrollWidth <= el.clientWidth));
    await page.keyboard.press("Escape");
    await dialog.waitFor({ state: "hidden" });
    assert(await view.evaluate((el) => document.activeElement === el));
  }
  // The original must stay available after a failed preview. A page that
  // loses its session must stop displaying even an already decoded photo.
  const view = page.getByRole("button", { name: "عرض الصورة" }).first();
  const dialog = page.getByRole("dialog");
  await page.route(
    "**/documents/*",
    (route) => route.fulfill({ status: 503 }),
    { times: 1 },
  );
  await view.click();
  await dialog.getByRole("alert").waitFor();
  await check(page);
  await page.keyboard.press("Escape");
  await dialog.waitFor({ state: "hidden" });
  await view.click();
  await dialog.getByRole("img").evaluate((el) => el.decode());
  const replacement = await context.newPage();
  await replacement.goto(fixtureOrigin);
  await replacement.getByText("Ari", { exact: true }).click();
  await replacement.waitForURL(fixtureOrigin + "/cases/ari");
  await page.waitForURL(fixtureOrigin + "/?session=changed");
  assert.equal(await page.locator("dialog img").count(), 0);
  console.log(
    "PNG and JPEG originals, stale view, truncated uploads, preview retry, session change, blob cleanup and keyboard zoom in three languages passed",
  );
}
