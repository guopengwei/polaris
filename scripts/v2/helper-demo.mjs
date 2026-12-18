import assert from "node:assert/strict";
import { check } from "./check-page.mjs";
import { fixtureOrigin } from "./local-state.mjs";

export async function helperDemo(
  profile,
  mei,
  lin,
  pulse,
  patientRequest,
  capture,
) {
  const button = (page, name) =>
    page.getByRole("button", { name, exact: true });
  const kai = await profile("Kai", true);
  const request = "Shift request " + crypto.randomUUID().slice(0, 8);
  await mei.getByLabel("Invite someone").selectOption("kai@example.test");
  await mei
    .getByRole("combobox", { name: "Access" })
    .selectOption("coordinate");
  await button(mei, "Invite").click();
  await mei.getByText("Invitation saved in their inbox").waitFor();
  await kai.goto(fixtureOrigin + "/inbox");
  await kai.getByText("Accept · Coordinate").click();
  await kai.waitForURL("**/cases/mei");
  await kai.goto(fixtureOrigin + "/cases/mei/circle");
  await lin.setViewportSize({ width: 375, height: 900 });
  await lin.getByText("No other helpers have opted in yet.").waitFor();
  await button(kai, "Receive helper requests").click();
  const form = lin.getByRole("group", { name: "Ask other helpers" });
  const message = form.getByLabel("Request for helpers");
  const confirm = form.getByLabel(/I reviewed this request for Kai/);
  const send = button(form, "Send to helpers");
  await form.getByLabel("Kai", { exact: true }).check();
  assert.equal(await message.inputValue(), "");
  await message.fill("Unreviewed");
  await confirm.check();
  await message.fill(request);
  assert(!(await confirm.isChecked()));
  assert(await send.isDisabled());
  await confirm.check();
  await check(lin);
  await capture(lin, "helper-support");
  await send.click();
  await kai.getByText(request, { exact: true }).waitFor();
  await lin.getByText(request, { exact: true }).waitFor();
  assert(!(await kai.content()).includes(patientRequest));
  assert(!(await kai.content()).includes(pulse));
  await mei.reload();
  assert(!(await mei.content()).includes(request));
  assert(!(await mei.content()).includes(pulse));
  await checkTranslations(lin, request, capture);
  await message.fill("Unsent second request");
  await form.getByLabel("Kai", { exact: true }).check();
  await confirm.check();
  await button(kai, "Stop receiving requests").click();
  await lin.getByText(/Availability changed. Choose/).waitFor();
  assert(await send.isDisabled());
  await button(kai, "Receive helper requests").click();
  await button(kai, "Stop receiving requests").waitFor();
  assert(!(await kai.content()).includes(request));
  await button(lin, "Clear recipients").click();
  // Disable the separate helper-support subscription. Only the shared
  // task can account for the update to Lin when Kai leaves.
  await button(kai, "Stop receiving requests").click();
  await button(kai, "Receive helper requests").waitFor();
  await checkDiscussion(mei, lin, kai, capture);
  const ask = mei.locator("#ask-for-help");
  const ride = "Shared pickup " + crypto.randomUUID().slice(0, 8);
  const card = (page) => page.getByRole("article").filter({ hasText: ride });
  const text = ask.getByLabel("What do you need?");
  await text.fill(ride);
  await ask.getByLabel(/Lin/).check();
  await ask.getByLabel(/Kai/).check();
  await button(ask, "Share request").click();
  await button(card(kai), "Accept task").click();
  await card(lin)
    .getByText(/Kai · Accepted/)
    .waitFor();
  const draft = "Unsent errand " + crypto.randomUUID().slice(0, 8);
  await text.fill(draft);
  await ask.getByLabel(/Kai/).check();
  const update = mei.getByRole("textbox", { name: "New update", exact: true });
  const recipients = mei.getByRole("group", { name: "Share this update with" });
  const privateText = "Not yet shared " + crypto.randomUUID().slice(0, 8);
  await update.fill(privateText);
  await recipients.getByLabel(/Kai/).check();
  await recipients.getByLabel(/Lin/).check();
  await button(mei, "Remove Kai").click();
  await button(mei, "Choose readers again").waitFor();
  assert(await button(mei, "Share update").isDisabled());
  assert.equal(await update.inputValue(), privateText);
  await button(mei, "Choose readers again").click();
  assert.equal(
    await recipients.getByRole("checkbox", { checked: true }).count(),
    0,
  );
  assert(!(await lin.content()).includes(privateText));
  await button(card(lin), "Accept task").waitFor();
  await ask.getByText(/A reader’s access changed/).waitFor();
  assert(await button(ask, "Share request").isDisabled());
  assert.equal(await text.inputValue(), draft);
  await mei.setViewportSize({ width: 375, height: 900 });
  await check(mei);
  await capture(mei, "task-readers");
  await button(ask, "Clear selection").click();
  await ask.getByLabel(/Lin/).check();
  assert(await button(ask, "Share request").isEnabled());
  assert(!(await lin.content()).includes(draft));
  await button(card(lin), "Accept task").click();
  await card(mei)
    .getByText(/Lin · Accepted/)
    .waitFor();
  await card(lin).getByText("Update task").click();
  await button(card(lin), "Mark as done").click();
  await card(mei)
    .getByText(/Lin · Completed/)
    .waitFor();
  console.log(
    "Live task release, stale draft selection, new acceptance and completion passed",
  );
  await kai.waitForURL("**/inbox");
  await kai.context().close();
  await lin.setViewportSize({ width: 1024, height: 900 });
  console.log(
    "Helper opt-in, private audience, live withdrawal and re-entry passed",
  );
}

// A second tab exercises the translated form and the already shared copy.
// Restore the English cookie before resuming the live withdrawal exercise.
async function checkTranslations(lin, request, capture) {
  const tab = await lin.context().newPage();
  tab.setDefaultTimeout(12000);
  await tab.setViewportSize({ width: 375, height: 900 });
  const locale = (value) =>
    lin
      .context()
      .addCookies([{ name: "polaris_v2_lang", value, url: fixtureOrigin }]);
  try {
    for (const [lang, label] of [
      ["en", "Ask other helpers"],
      ["zh", "向其他照护者求助"],
      ["ar", "اطلب مساعدة الآخرين"],
    ]) {
      await locale(lang);
      await tab.emulateMedia({
        colorScheme: lang === "ar" ? "dark" : "light",
        reducedMotion: "reduce",
      });
      await tab.goto(fixtureOrigin + "/cases/mei/circle");
      await tab.getByText(request, { exact: true }).waitFor();
      assert.equal(
        await tab.locator("html").getAttribute("dir"),
        lang === "ar" ? "rtl" : "ltr",
      );
      await tab.evaluate(() => {
        document.documentElement.style.fontSize = "200%";
      });
      const group = tab.getByRole("group", { name: label });
      await group.getByLabel("Kai", { exact: true }).check();
      await group.getByRole("textbox").fill("Shift · 轮班 · مناوبة");
      const confirm = group.getByRole("checkbox").last();
      await confirm.focus();
      await tab.keyboard.press("Space");
      assert(await group.getByRole("button").isEnabled());
      await check(tab);
      if (lang === "ar") await capture(tab, "helper-support-ar");
    }
    console.log(
      "Helper audience review passed at 375 px and 200% in English, Chinese and Arabic",
    );
  } finally {
    await locale("en");
    await tab.close();
  }
}

async function checkDiscussion(mei, lin, kai, capture) {
  const update = "Pick-up location " + crypto.randomUUID().slice(0, 8);
  const reply = "Outside the main entrance";
  const draft = "Meeting at the blue sign";
  const card = (page) => page.getByRole("article").filter({ hasText: update });
  const button = (page, name) =>
    page.getByRole("button", { name, exact: true });
  const recipients = mei.getByRole("group", { name: "Share this update with" });
  await mei.getByLabel("New update", { exact: true }).fill(update);
  await recipients.getByLabel(/Kai/).check();
  await recipients.getByLabel(/Lin/).check();
  await button(mei, "Share update").click();
  await card(kai).getByLabel("Reply").fill(reply);
  await button(card(kai), "Send reply").click();
  await card(lin).getByText(reply).waitFor();
  await card(lin).getByLabel("Reply").fill(draft);
  assert.equal(await lin.locator('div[role="status"]').first().innerText(), "");
  await card(mei).getByText("Manage readers").click();
  await button(card(mei), "Stop sharing with Kai").click();
  await card(kai).waitFor({ state: "detached" });
  await button(card(lin), "Use current readers").waitFor();
  assert.equal(await card(lin).getByLabel("Reply").inputValue(), draft);
  assert(await button(card(lin), "Send reply").isDisabled());
  await check(lin);
  await card(lin).scrollIntoViewIfNeeded();
  await capture(lin, "discussion-readers");
  await button(card(lin), "Use current readers").click();
  await button(card(lin), "Send reply").click();
  await card(mei).getByText(draft).waitFor();
  await kai.reload();
  await kai.getByLabel("Your observation").waitFor();
  const html = await kai.content();
  for (const hidden of [update, reply, draft]) assert(!html.includes(hidden));
  console.log(
    "Stopped one discussion, preserved other access and confirmed changed reply readers",
  );
}
