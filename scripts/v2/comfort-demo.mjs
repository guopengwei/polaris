import assert from "node:assert/strict";
import { check } from "./check-page.mjs";
import { fixtureOrigin } from "./local-state.mjs";

const button = (page, name) => page.getByRole("button", { name, exact: true });
export async function checkComfort(browser, plan) {
  const context = await browser.newContext({
    storageState: await plan.context().storageState(),
    viewport: { width: 375, height: 900 },
    reducedMotion: "reduce",
  });
  try {
    const today = await context.newPage();
    today.setDefaultTimeout(12000);
    await today.goto(fixtureOrigin + "/cases/mei");
    const log = today.getByLabel("Symptom log");
    const unsent = "Private unsent note";
    await log.fill(unsent);
    const entry = plan.getByRole("combobox", { name: "Entry", exact: true });
    const save = button(plan, "Save entry");
    const phone = plan.getByLabel("Phone number");
    const wish = "Quiet time in the afternoon";
    await entry.selectOption("directive");
    await plan.getByRole("textbox").first().fill(wish);
    await save.click();
    const wishes = today.getByRole("link", { name: wish, exact: true });
    await wishes.waitFor();
    await entry.selectOption("contact");
    await plan.getByRole("textbox").first().fill("Sample home support");
    await phone.fill("1 ()");
    assert(await save.isDisabled());
    await plan.getByText(/Enter at least three digits/).waitFor();
    const old = "+1 (555) 010-1000";
    const latest = "+1 (555) 010-2000";
    const calls = (page) => page.locator('a[href^="tel:"]');
    await phone.fill(old);
    await save.click();
    await calls(today).filter({ hasText: old }).waitFor();
    const previous = plan.getByRole("article").filter({ hasText: old });
    await button(previous, "Edit entry").click();
    assert.equal(await phone.inputValue(), old);
    await phone.fill(latest);
    await save.click();
    await calls(today).filter({ hasText: latest }).waitFor();
    assert.equal(await calls(today).count(), 1);
    assert.equal(await calls(today).getAttribute("href"), "tel:+15550102000");
    // The Today tab can receive its live update before Plan reloads.
    // Check the old number in the same revision that marks it historical.
    await previous.getByText("Previous version").waitFor();
    assert.equal(await calls(previous).count(), 0);
    assert.equal(await calls(plan).getAttribute("href"), "tel:+15550102000");
    await today
      .getByRole("link", { name: "Ask for a break or other help" })
      .click();
    await today.locator("#ask-for-help:focus").waitFor();
    await today
      .getByRole("link", { name: "Comfort check-in and urgent help" })
      .click();
    await today.locator("#today-check-in:focus").waitFor();
    await check(today);
    await wishes
      .locator("xpath=ancestor::section")
      .screenshot({ path: "test-results/care-space-comfort.png" });
    await button(plan, "Turn off").click();
    await today.getByText("How are you feeling?", { exact: true }).waitFor();
    assert.equal(await wishes.count(), 0);
    assert.equal(await calls(today).getAttribute("href"), "tel:+15550102000");
    assert.equal(await log.inputValue(), unsent);
    const current = plan.getByRole("article").filter({ hasText: latest });
    await current
      .getByText("Remove from current plan", { exact: true })
      .click();
    await button(current, "Confirm removal").click();
    await calls(today).waitFor({ state: "detached" });
    await plan
      .getByRole("status")
      .filter({ hasText: "Removed from current plan" })
      .waitFor();
    assert.equal(await calls(plan).count(), 0);
    await button(plan, "Turn on").click();
    await wishes.waitFor();
    assert.equal(await calls(today).count(), 0);
    assert.equal(await log.inputValue(), unsent);
    await context.setOffline(true);
    await log.fill("I cannot breathe");
    await today.locator("#today-check-in").getByRole("alert").first().waitFor();
    console.log(
      "Comfort preferences, current calls, live corrections, unsent text and offline urgent help passed",
    );
  } finally {
    await context.close();
  }
}
