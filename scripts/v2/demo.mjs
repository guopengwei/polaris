import assert from "node:assert/strict";
import { chromium } from "@playwright/test";
import {
  checkDictationLanguages,
  dictateCheckIn,
  loseTeamResponse,
  verifyInterruptedCheckIn,
} from "./check-in-demo.mjs";
import { check, checkDoubleText } from "./check-page.mjs";
import { mockDictation } from "./companion-demo.mjs";
import {
  applyForDrill,
  verifyActiveGrant,
  verifyCredentialRenewal,
  verifyPendingMembership,
} from "./credential-demo.mjs";
import { doseDemo } from "./dose-demo.mjs";
import { helperDemo } from "./helper-demo.mjs";
import { fixtureOrigin } from "./local-state.mjs";
import {
  assignSecondCase,
  finishSecondCase,
  openFollowUp,
  sendReviewedHandoff,
  verifyTwoCases,
} from "./nurse-demo.mjs";
import { interruptRefresh, openToday } from "./offline-demo.mjs";
import { sessionDemo, viewHeaders } from "./session-demo.mjs";

const base = fixtureOrigin;
const browser = await chromium.launch({
  executablePath: process.env.BROWSER_BIN,
});
const button = (page, name) => page.getByRole("button", { name, exact: true });
async function profile(name, live, timezoneId) {
  const context = await browser.newContext({
    viewport: { width: name === "Mei" ? 375 : 1024, height: 900 },
    reducedMotion: "reduce",
    timezoneId,
  });
  const page = await context.newPage();
  page.setDefaultTimeout(15000);
  page.on("pageerror", (error) => console.error(error.message.slice(0, 100)));
  if (!live)
    await page.addInitScript(() => {
      window.WebSocket = undefined;
    });
  if (live && (name === "Lin" || name === "Sam"))
    await page.addInitScript(() => {
      window.WebSocket = class extends WebSocket {
        constructor(...args) {
          super(...args);
          window.testSocket = this;
        }
      };
    });
  await page.goto(base);
  await page.getByText(name, { exact: true }).click();
  await page.waitForSelector("main h1");
  return page;
}
async function captureRehearsal(page, name) {
  if (
    process.env.POLARIS_V2_REHEARSAL &&
    process.env.V2_OWNED_REHEARSAL === process.env.POLARIS_V2_REHEARSAL
  )
    await page.screenshot({
      path: `test-results/care-space-${name}.png`,
      fullPage: true,
    });
}
async function followUp(mei, lin, secret) {
  const kai = await profile("Kai", true);
  await mei.getByLabel("Invite someone").selectOption("kai@example.test");
  await mei.getByRole("combobox", { name: "Access" }).selectOption("view");
  await button(mei, "Invite").click();
  await mei.getByText("Invitation saved in their inbox").waitFor();
  await kai.goto(base + "/inbox");
  await kai.getByText("Accept · View").click();
  await kai.waitForURL("**/cases/mei");
  await kai.goto(base + "/cases/mei/circle");
  await lin.goto(base + "/cases/mei");
  await mei.goto(base + "/cases/mei/plan");
  await mei.setViewportSize({ width: 375, height: 900 });
  const title = "Private past visit " + crypto.randomUUID().slice(0, 8);
  const summary = "Reviewed note " + crypto.randomUUID().slice(0, 8);
  const task = "Arrange another ride " + crypto.randomUUID().slice(0, 8);
  await mei.getByRole("combobox", { name: "Entry" }).selectOption("visit");
  await mei.getByRole("textbox").first().fill(title);
  await mei.getByLabel(/Local date and time/).fill("2025-01-10T09:00");
  await button(mei, "Save entry").click();
  const visit = mei.getByRole("article").filter({ hasText: title });
  await visit.getByText("Review a visit update").click();
  const note = visit.getByRole("group", { name: "Visit summary" });
  assert.equal(await note.getByRole("textbox").inputValue(), "");
  await note.getByRole("textbox").fill("Unreviewed text");
  await note.getByLabel(/Kai/).check();
  await button(visit, "Add a proposed task").click();
  const proposal = visit.getByRole("group", { name: "Task 1" });
  assert.equal(await proposal.getByLabel(/Kai/).count(), 0);
  await proposal.getByLabel(/Lin/).check();
  await proposal.getByRole("textbox").fill(task);
  await button(visit, "Review text and recipients").click();
  const confirm = visit.getByLabel(/This visit took place/);
  await confirm.check();
  await button(visit, "Edit before sharing").click();
  await note.getByRole("textbox").fill(summary);
  await button(visit, "Review text and recipients").click();
  assert(!(await confirm.isChecked()));
  assert(await button(visit, "Share visit update").isDisabled());
  assert(!(await lin.content()).includes(task));
  assert(!(await kai.content()).includes(summary));
  await confirm.check();
  await check(mei);
  await captureRehearsal(mei, "visit");
  await button(visit, "Share visit update").click();
  await visit.getByText("View shared visit update").click();
  await mei.locator("article:target").filter({ hasText: summary }).waitFor();
  await kai.getByText(summary).waitFor();
  await lin.getByText(task).waitFor();
  for (const [actor, hidden] of [
    [lin, summary],
    [kai, task],
  ]) {
    const html = await actor.content();
    for (const text of [title, secret, hidden, "Unreviewed text"])
      assert(!html.includes(text));
  }
  await button(mei, "Remove Kai").click();
  await kai.waitForURL("**/inbox");
  await kai.context().close();
  console.log(
    "Reviewed visit, separate audiences and private source isolation passed",
  );
}
async function invitations(mei, lin) {
  const headers = await viewHeaders(lin);
  const invite = async () => {
    await button(mei, "Invite").click();
    await mei.getByText("Invitation saved in their inbox").waitFor();
    await lin.reload();
    const form = lin.locator('form[action="/api/invitations/reply"]');
    const id = await form.locator("input[name=invitation]").inputValue();
    const reference = id.slice(0, 13).toUpperCase();
    await form.getByText(reference).waitFor();
    await mei.getByText(reference).waitFor();
    const data = await lin.request.get(base + "/inbox.data");
    assert.equal(data.status(), 200);
    for (const response of [await lin.content(), await data.text()]) {
      assert(response.includes(id));
      assert(!response.includes("mei"));
      assert(!response.includes("Mei"));
    }
    return id;
  };
  const withdrawn = await invite();
  await button(mei, "Invite").click();
  await mei
    .getByRole("alert")
    .filter({ hasText: "Invitation not sent." })
    .waitFor();
  await mei.getByText(withdrawn.slice(0, 13).toUpperCase()).waitFor();
  await lin.setViewportSize({ width: 375, height: 900 });
  await lin.evaluate(() => {
    document.documentElement.style.fontSize = "200%";
  });
  await check(lin);
  await check(mei);
  await captureRehearsal(lin, "invitation");
  await captureRehearsal(mei, "pending");
  for (const language of ["zh", "ar", "en"]) {
    for (const page of [mei, lin]) {
      await page
        .context()
        .addCookies([{ name: "polaris_v2_lang", value: language, url: base }]);
      await page.emulateMedia({
        colorScheme: language === "ar" ? "dark" : "light",
      });
      await page.reload();
      await page.getByText(withdrawn.slice(0, 13).toUpperCase()).waitFor();
      const { lang, dir } = await page.evaluate(() => {
        const root = document.documentElement;
        root.style.fontSize = "200%";
        return { lang: root.lang, dir: root.dir };
      });
      assert.equal(lang, language);
      assert.equal(dir, language === "ar" ? "rtl" : "ltr");
      await check(page);
    }
  }
  console.log(
    "Pending and received invitations passed at 375 px and 200% in English, Chinese and Arabic",
  );
  await button(mei, "Withdraw invitation · lin@example.test").click();
  await mei.getByText("Invitation withdrawn").waitFor();
  const stale = await lin.request.post(base + "/api/invitations/reply", {
    headers,
    form: { invitation: withdrawn, decision: "accept" },
    maxRedirects: 0,
  });
  assert.equal(stale.status(), 303);
  assert.equal(stale.headers().location, base + "/inbox?reply=unavailable");
  await lin.goto(stale.headers().location);
  await lin
    .getByRole("alert")
    .filter({ hasText: "no longer available" })
    .waitFor();
  const declined = await invite();
  assert.notEqual(withdrawn, declined);
  const old = await lin.request.post(base + "/api/cases/mei/actions", {
    headers,
    data: { key: declined, input: { kind: "accept", invitation: declined } },
  });
  assert.equal(old.status(), 400);
  await button(lin, "Decline").click();
  await lin.waitForURL("**/inbox");
  await mei.getByText("Pending invitations").waitFor({ state: "detached" });
  assert.equal((await lin.request.get(base + "/cases/mei")).status(), 404);
  await lin.setViewportSize({ width: 1024, height: 900 });
  console.log(
    "Opaque invitation, withdrawal, stale acceptance and decline passed",
  );
}
async function run(live) {
  const mei = await profile("Mei", live);
  const lin = await profile("Lin", live);
  const action = base + "/api/cases/mei/actions";
  const headers = await viewHeaders(lin);
  const ride =
    "Ride to Thursday’s visit · " + new Date().toISOString().slice(11, 19);
  const secret =
    "I’d like a quiet evening after the visit. · " +
    new Date().toISOString().slice(11, 19);
  await mei.goto(base + "/cases/mei/circle");
  if (await button(mei, "Remove Lin").count()) {
    await button(mei, "Remove Lin").click();
    await mei.getByText("Access removed").waitFor();
  }
  await lin.reload();
  if (
    live &&
    process.env.POLARIS_V2_REHEARSAL &&
    process.env.V2_OWNED_REHEARSAL === process.env.POLARIS_V2_REHEARSAL
  )
    await invitations(mei, lin);
  if (!(await lin.getByText(/Accept · Coordinate/).count())) {
    await button(mei, "Invite").click();
    await mei.getByText("Invitation saved in their inbox").waitFor();
    await lin.reload();
  }
  await lin.getByText(/Accept · Coordinate/).click();
  await lin.waitForURL("**/cases/mei");
  await mei.goto(base + "/cases/mei");
  const checkInStart = performance.now();
  await mei.getByLabel("Symptom log").fill(secret);
  await button(mei, "Save privately").focus();
  await mei.keyboard.press("Enter");
  await mei
    .getByRole("status")
    .filter({ hasText: "Saved privately" })
    .waitFor();
  await mei.locator("article").getByText(secret, { exact: true }).waitFor();
  console.log(
    "Automated check-in milliseconds",
    Math.round(performance.now() - checkInStart),
  );
  if (
    process.env.POLARIS_V2_REHEARSAL &&
    process.env.V2_OWNED_REHEARSAL === process.env.POLARIS_V2_REHEARSAL
  )
    await verifyInterruptedCheckIn(mei, lin, live, captureRehearsal);
  if (live) {
    await lin.waitForFunction(() => window.testSocket?.readyState === 1);
    await lin.evaluate(() => {
      window.originalSocket = window.testSocket;
      window.originalSocket.onmessage = null;
    });
  }
  await mei.getByLabel("What do you need?").fill(ride);
  await mei.getByRole("checkbox", { name: /Lin/ }).check();
  await mei.route(
    "**/api/cases/mei/actions",
    async (route) => {
      await route.fetch();
      await route.abort();
    },
    { times: 1 },
  );
  await mei
    .getByRole("button", { name: "Share request", disabled: false })
    .waitFor();
  await button(mei, "Share request").evaluate((button) => {
    button.click();
    button.click();
  });
  await mei.getByText(/Couldn’t confirm/).waitFor();
  await button(mei, "Share request").click();
  await mei.getByText("Request shared").waitFor();
  if (live) {
    await lin.evaluate(() => window.originalSocket.close());
    await lin.waitForFunction(
      () =>
        window.originalSocket &&
        window.testSocket !== window.originalSocket &&
        window.testSocket.readyState === 1,
    );
    console.log("Missed hint and socket reconnect without navigation passed");
  } else await button(lin, "Refresh").click();
  await lin.getByText(ride).waitFor();
  assert.equal(await lin.getByText(ride).count(), 1);
  assert(!(await lin.content()).includes(secret));
  await lin
    .getByRole("article")
    .filter({ hasText: ride })
    .getByRole("button")
    .click();
  if (!live) {
    await lin.getByText("Task accepted").waitFor();
    await button(mei, "Refresh").click();
  }
  await mei
    .getByRole("article")
    .filter({ hasText: ride })
    .getByText(/Lin · Accepted/)
    .waitFor();
  const wrong = await lin.request.get(base + "/api/cases/mei/ws", {
    headers: { Origin: "https://unrelated.example" },
  });
  assert.equal(wrong.status(), 403);
  for (const width of [375, 768, 1024, 1440]) {
    await mei.setViewportSize({ width, height: 900 });
    await check(mei);
    if (live)
      await mei.screenshot({
        path: "test-results/care-space-" + width + ".png",
        fullPage: true,
      });
  }
  if (live) {
    const privatePulse = "Private pulse " + crypto.randomUUID();
    const request = "Please swap shifts " + crypto.randomUUID().slice(0, 6);
    await openToday(lin, live);
    await lin.getByLabel("Topic (optional)").selectOption("sleep");
    await lin.context().setOffline(true);
    await lin.getByLabel("Caregiver Pulse").fill("I cannot breathe");
    await lin.getByRole("alert").first().waitFor();
    await lin.context().setOffline(false);
    await lin.getByLabel("Caregiver Pulse").fill(privatePulse);
    await button(lin, "Save entry").click();
    await lin.getByText(privatePulse).waitFor();
    await lin
      .getByRole("article")
      .filter({ hasText: privatePulse })
      .getByText("Sleep")
      .waitFor();
    await check(lin);
    await lin.getByRole("link", { name: "My private history" }).click();
    await lin.getByText(privatePulse).waitFor();
    await lin
      .getByRole("link", { name: "Write a separate support request" })
      .click();
    assert.equal(await lin.getByLabel(/Only you and/).inputValue(), "");
    await lin.getByLabel(/Only you and/).fill(request);
    await button(lin, "Send request").click();
    await lin.getByText(request).waitFor();
    await mei.goto(base + "/cases/mei/circle");
    await mei.getByText(request).waitFor();
    assert(!(await mei.content()).includes(privatePulse));
    const observation = "Home observation " + crypto.randomUUID().slice(0, 8);
    await lin.getByLabel("Your observation").fill(observation);
    await button(lin, "Share update").click();
    const thread = mei.getByRole("article").filter({ hasText: observation });
    await thread.getByLabel("Reply").fill("Thank you for the update.");
    await button(thread, "Send reply").click();
    await lin
      .getByRole("article")
      .filter({ hasText: observation })
      .getByText("Thank you for the update.")
      .waitFor();
    assert(!(await lin.content()).includes(secret));
    await check(lin);
    console.log(
      "Caregiver support, private pulse and attributed replies passed",
    );
    if (
      process.env.POLARIS_V2_REHEARSAL &&
      process.env.V2_OWNED_REHEARSAL === process.env.POLARIS_V2_REHEARSAL
    ) {
      await helperDemo(
        profile,
        mei,
        lin,
        privatePulse,
        request,
        captureRehearsal,
      );
      await doseDemo(profile, lin, captureRehearsal);
      await followUp(mei, lin, secret);
    }
  }
  await mei.goto(base + "/cases/mei/circle");
  await button(mei, "Remove Lin").click();
  await mei.getByText("Access removed").waitFor();
  if (live) await lin.waitForURL("**/inbox");
  assert.equal((await lin.request.get(base + "/cases/mei")).status(), 404);
  assert.equal(
    (
      await lin.request.post(action, {
        headers,
        data: {
          key: "retry",
          input: { kind: "checkin", text: "test", critical: false },
        },
      })
    ).status(),
    404,
  );
  await mei
    .getByRole("article")
    .filter({ hasText: ride })
    .getByText("Needs a helper")
    .waitFor();
  await mei
    .getByRole("article")
    .filter({ hasText: ride })
    .getByText(/No current reader can accept/)
    .waitFor();
  await openToday(mei, live);
  await mei.context().setOffline(true);
  await mei.getByLabel("Symptom log").fill("I cannot breathe");
  await mei.getByRole("alert").first().waitFor();
  await mei.context().setOffline(false);
  await mei.emulateMedia({ colorScheme: "dark" });
  await mei.getByLabel("Language").selectOption("ar");
  await mei.locator("html[dir=rtl]").waitFor();
  await checkDoubleText(mei);
  if (!live) await interruptRefresh(mei);
  await mei.close();
  await lin.close();
  console.log(live ? "WebSocket" : "HTTP", "demo passed");
}
async function drill() {
  const mei = await profile("Mei", true);
  const nora = await profile("Nora", true);
  const reviewer = await profile("Reviewer", true);
  const kai = await profile("Kai", true);
  const inspector = await profile("Inspector", true);
  const health = base + "/admin/health";

  assert.equal((await reviewer.request.get(health)).status(), 403);
  assert.equal(
    (
      await reviewer.request.post(health, {
        headers: await viewHeaders(reviewer),
      })
    ).status(),
    403,
  );
  assert.equal((await mei.request.get(health)).status(), 403);
  assert.equal(
    (
      await inspector.request.post(base + "/admin/credential", {
        headers: await viewHeaders(inspector),
        form: {
          review: "revoke",
          subject: "nora",
          previous: "",
          application: "",
          key: crypto.randomUUID(),
        },
      })
    ).status(),
    403,
  );
  assert.equal(
    (await inspector.request.get(base + "/cases/mei")).status(),
    404,
  );
  await inspector.getByRole("link", { name: "System health" }).click();
  assert.equal(await inspector.getByText("Ledger mismatches").count(), 0);
  await button(inspector, "Inspect system").click();
  await inspector.getByText("Ledger mismatches").waitFor();
  assert(!(await inspector.content()).includes("Mei"));
  await captureRehearsal(inspector, "health");
  await inspector.setViewportSize({ width: 375, height: 900 });
  await inspector.evaluate(() => {
    document.documentElement.style.fontSize = "200%";
  });
  await check(inspector);
  await inspector.close();
  console.log("Audited system inspection and role isolation passed");
  // Native controls can look changed even if the cookie handler missed
  // the interaction. Pause all bundles until we inspect the server HTML.
  const scripts = Promise.withResolvers();
  await nora.route("**/assets/*.js", async (route) => {
    await scripts.promise;
    await route.continue();
  });
  const visitSettings = nora.getByRole("link", { name: "Settings" }).click();
  const large = nora.getByLabel("Large text");
  try {
    await large.waitFor();
    assert(await large.isDisabled());
    assert(await nora.locator("header select").isDisabled());
  } finally {
    scripts.resolve();
    await visitSettings;
    await nora.unroute("**/assets/*.js");
  }
  if (await button(nora, "Allow simulated alerts").count())
    await button(nora, "Allow simulated alerts").click();
  await button(nora, "Turn off simulated alerts").waitFor();
  await large.check();
  await nora.locator("html.large").waitFor();
  await nora.locator("header select").selectOption("zh");
  await nora.locator('html.large[lang="zh"]').waitFor();
  await nora.locator("header select").selectOption("en");
  await nora.locator('html.large[lang="en"]').waitFor();
  assert(await large.isChecked());
  console.log("Delayed display controls and saved preferences passed");
  await check(nora);
  await nora.getByRole("link", { name: "Inbox" }).click();
  const nurses = [
    [nora, "Nora"],
    [kai, "Kai"],
  ];
  await mei.goto(base + "/cases/mei/circle");
  const isolated =
    process.env.POLARIS_V2_REHEARSAL &&
    process.env.V2_OWNED_REHEARSAL === process.env.POLARIS_V2_REHEARSAL;
  if (isolated) await verifyPendingMembership(mei, nora, captureRehearsal);
  for (const [person, name] of nurses) {
    await applyForDrill(person);
    await reviewer.reload();
    await reviewer.getByLabel("Applicant").selectOption(name.toLowerCase());
    if (
      name === "Nora" &&
      process.env.POLARIS_V2_REHEARSAL &&
      process.env.V2_OWNED_REHEARSAL === process.env.POLARIS_V2_REHEARSAL
    )
      await verifyCredentialRenewal(reviewer, person, captureRehearsal);
    await button(reviewer, "Approve for one hour").click();
    if (await button(mei, "Remove " + name).count()) {
      await button(mei, "Remove " + name).click();
      await button(mei, "Remove " + name).waitFor({ state: "detached" });
    }
    await person.reload();
    const invite = person.getByText(/Accept · Nurse drill/);
    if (!(await invite.count())) {
      await mei
        .getByLabel("Invite someone")
        .selectOption(name.toLowerCase() + "@example.test");
      await mei.getByRole("combobox", { name: /Access/ }).selectOption("nurse");
      await button(mei, "Invite").click();
      await mei.getByText("Invitation saved in their inbox").waitFor();
      await person.reload();
    }
    await invite.click();
    await person.waitForURL("**/cases/mei");
    await button(mei, "Remove " + name).waitFor();
  }
  if (isolated) await mockDictation(mei);
  await mei.goto(base + "/cases/mei");
  const ari = await profile("Ari", true);
  if (isolated) {
    await assignSecondCase(ari, nora);
    await dictateCheckIn(mei, captureRehearsal);
    await loseTeamResponse(mei);
  } else {
    await mei.getByLabel("Symptom log").fill("Synthetic review");
    await mei
      .getByLabel("Visible to")
      .selectOption({ label: "Nora · Nurse drill" });
    await mei.getByLabel(/Also allow a handoff/).selectOption({ label: "Kai" });
    await button(mei, "Share for drill").click();
  }
  await mei.getByText(/Assigned in drill/).waitFor();
  const current = mei
    .getByRole("article")
    .filter({ hasText: "Synthetic review" })
    .first();
  await current.getByText(/Assigned to Nora · Drill deadline/).waitFor();
  await nora.goto(base + "/inbox");
  if (isolated) await verifyTwoCases(nora, captureRehearsal);
  await openFollowUp(nora, "Mei", "Synthetic review", "Second case review");
  await button(nora, "Acknowledge").click();
  await nora.getByText(/Offer handoff to/).click();
  for (const field of [
    "Situation",
    "Background",
    "Assessment",
    "Recommendation",
  ])
    await nora.getByLabel(field, { exact: true }).fill("Sample " + field);
  const reviewed = nora.getByLabel(/I checked the observation/);
  await reviewed.check();
  await nora
    .getByLabel("Background", { exact: true })
    .fill("Revised background");
  assert(!(await reviewed.isChecked()));
  await reviewed.check();
  if (isolated) await sendReviewedHandoff(nora);
  else await button(nora, "Send handoff").click();
  await nora
    .getByText(/Handoff offered to Kai.*You remain responsible/)
    .waitFor();
  await nora.getByText("Sample Situation").waitFor();
  await current.getByText("Assigned to Nora", { exact: true }).waitFor();
  assert(!(await mei.content()).includes("Sample Situation"));
  await kai.goto(base + "/inbox");
  await kai.getByText("Sample Situation").waitFor();
  await kai.getByText(/Handoff offered/).waitFor();
  const handoff = kai.locator("p").filter({ hasText: "Handoff from Nora" });
  await handoff.waitFor();
  const offeredAt = await handoff.locator("time").getAttribute("datetime");
  assert.match(offeredAt, /Z$/);
  assert.equal(await kai.getByText(/Accepted at/).count(), 0);
  assert.equal(await kai.getByText(/Awaiting acknowledgment/).count(), 0);
  await kai.setViewportSize({ width: 375, height: 900 });
  await check(kai);
  await captureRehearsal(kai, "handoff");
  await button(kai, "Accept responsibility").click();
  await kai.getByText(/Handoff accepted/).waitFor();
  await handoff.filter({ hasText: "Accepted at" }).waitFor();
  assert.equal(
    await handoff.locator("time").first().getAttribute("datetime"),
    offeredAt,
  );
  assert.match(
    await handoff.locator("time").nth(1).getAttribute("datetime"),
    /Z$/,
  );
  assert(!(await mei.content()).includes("Handoff from Nora"));
  await check(kai);
  await nora.getByText("No open follow-ups.").waitFor({ timeout: 7000 });
  await current.getByText("Assigned to Kai", { exact: true }).waitFor();
  const reply = "Reviewed " + crypto.randomUUID().slice(0, 8);
  await kai.getByLabel(/Reviewed reply/).fill(reply);
  await button(kai, "Share reply and resolve").click();
  await mei.getByText(reply).waitFor();
  const signed = current.locator(".observation");
  await signed.getByText("Reply from Kai", { exact: true }).waitFor();
  assert.match(await signed.locator("time").getAttribute("datetime"), /Z$/);
  assert(!(await mei.content()).includes("Sample Situation"));
  assert.equal(await current.getByText(/Assigned to/).count(), 0);
  if (isolated)
    await current.screenshot({
      path: "test-results/care-space-nurse-reply.png",
    });
  if (isolated) {
    await finishSecondCase(ari, nora, kai);
    await checkDictationLanguages(browser, mei);
  }
  const replacement = "Lost coverage " + crypto.randomUUID().slice(0, 8);
  await mei.getByLabel("Symptom log").fill(replacement);
  await mei
    .getByLabel("Visible to")
    .selectOption({ label: "Nora · Nurse drill" });
  await button(mei, "Share for drill").click();
  const lost = mei.getByRole("article").filter({ hasText: replacement });
  await lost.getByText(/Assigned to Nora/).waitFor();
  await mei.goto(base + "/cases/mei/circle");
  for (const [, name] of nurses) {
    await button(mei, "Remove " + name).click();
    await button(mei, "Remove " + name).waitFor({ state: "detached" });
    await reviewer.reload();
    await reviewer.getByLabel("Applicant").selectOption(name.toLowerCase());
    await button(reviewer, "Withdraw approval").click();
    if (name === "Nora") {
      await mei.goto(base + "/cases/mei");
      await lost.getByText(/no current coverage/).waitFor();
      await kai.goto(base + "/inbox");
      assert(!(await kai.content()).includes(replacement));
      async function ask() {
        await lost.getByText("Request backup for this check-in").click();
        await lost.getByLabel("Backup nurse").selectOption({ label: "Kai" });
        await lost
          .getByLabel(/Share this check-in and its urgency with Kai/)
          .check();
        await button(lost, "Send backup request").click();
        await lost
          .getByText(/Waiting for backup acceptance from Kai/)
          .waitFor();
        await kai.reload();
        await kai.getByText(replacement).waitFor();
        assert(!(await kai.content()).includes("Sample Situation"));
      }
      await ask();
      await button(lost, "Withdraw backup request").click();
      await lost.getByText("Request backup for this check-in").waitFor();
      await kai.reload();
      assert(!(await kai.content()).includes(replacement));
      await ask();
      await kai
        .getByLabel(
          /I reviewed this check-in and can take responsibility for Mei/,
        )
        .check();
      await button(kai, "Accept backup responsibility").click();
      await lost.getByText("Assigned to Kai", { exact: true }).waitFor();
      await kai.getByLabel(/Reviewed reply/).fill("Reviewed after replacement");
      await button(kai, "Share reply and resolve").click();
      await lost.getByText("Reviewed after replacement").waitFor();
      await lost.getByText("Reply from Kai", { exact: true }).waitFor();
      await mei.goto(base + "/cases/mei/circle");
      console.log(
        "Lost coverage, backup withdrawal, acceptance and reply passed",
      );
    }
  }
  console.log("Synthetic nurse drill passed");
  const sam = await profile("Sam", true);

  await applyForDrill(sam);
  await reviewer.reload();
  await reviewer.getByLabel("Applicant").selectOption("sam");
  await button(reviewer, "Approve for one hour").click();
  for (const [owner, id] of [
    [mei, "mei"],
    [ari, "ari"],
  ]) {
    await owner.goto(base + "/cases/" + id + "/circle");
    const remove = button(owner, "Remove Sam");
    if (await remove.count()) {
      await remove.click();
      await remove.waitFor({ state: "detached" });
    }
    await sam.goto(base + "/inbox");
    if (!(await sam.getByText("Accept · Navigator drill").count())) {
      await owner.getByLabel("Invite someone").selectOption("sam@example.test");
      await owner
        .getByRole("combobox", { name: "Access" })
        .selectOption("navigator");
      await button(owner, "Invite").click();
      await owner.getByText("Invitation saved in their inbox").waitFor();
      await sam.reload();
    }
    await sam.getByText("Accept · Navigator drill").click();
    await sam.waitForURL("**/cases/" + id);
    await remove.waitFor();
  }
  const task = "Shared ride " + crypto.randomUUID().slice(0, 6);
  await mei.getByLabel("What do you need?").fill(task);
  await mei.getByRole("checkbox", { name: /Sam/ }).check();
  await button(mei, "Share request").click();
  await mei.getByText("Request shared").waitFor();
  await sam.goto(base + "/inbox");
  assert(!(await sam.content()).includes(task));
  await sam.setViewportSize({ width: 375, height: 900 });
  await captureRehearsal(sam, "inbox");
  await sam.evaluate(() => {
    document.documentElement.style.fontSize = "200%";
  });
  await check(sam);
  await sam.getByRole("link", { name: /Mei · Review request/ }).focus();
  await sam.keyboard.press("Enter");
  await sam.waitForURL(/cases\/mei\/circle#work-/);
  await sam.locator("article:target").filter({ hasText: task }).waitFor();
  assert(
    await sam
      .locator("article:target")
      .evaluate((el) => el === document.activeElement),
  );
  await sam
    .getByRole("article")
    .filter({ hasText: task })
    .getByRole("button")
    .click();
  await sam.getByText("Task accepted").waitFor();
  assert(!(await sam.content()).includes("Synthetic review"));
  await sam.goto(base + "/inbox");
  await sam.getByRole("link", { name: /Mei · View accepted task/ }).waitFor();
  await sam.getByText(/Assigned to Sam/).waitFor();
  await sam.getByRole("link", { name: /Mei · View accepted task/ }).click();
  const article = sam.locator("article:target");
  await article.getByText("Update task").click();
  await article.getByText("Return to shared tasks").click();
  await article.getByText("Accept task").click();
  await article.getByText("Update task").click();
  await article.getByText("Mark as done").click();
  await article.getByText(/Sam · Completed/).waitFor();
  await mei
    .getByRole("article")
    .filter({ hasText: task })
    .getByText(/Sam · Completed/)
    .waitFor();
  await sam.goto(base + "/inbox");
  assert.equal(
    await sam
      .getByRole("link", { name: /Mei · (Review request|View accepted task)/ })
      .count(),
    0,
  );
  console.log("Task return, fresh claim, completion and inbox removal passed");
  await sam.getByRole("link", { name: "Ari · Navigator drill" }).focus();
  await sam.keyboard.press("Enter");
  await sam.waitForURL("**/cases/ari");
  assert(!(await sam.content()).includes(task));
  assert.equal(
    (await sam.request.get(base + "/api/cases/ari/access")).status(),
    204,
  );
  await button(ari, "Remove Sam").click();
  await sam.waitForURL("**/inbox");
  assert.equal(
    (await sam.request.get(base + "/api/cases/ari/access")).status(),
    404,
  );
  assert.equal(
    (await sam.request.get(base + "/api/cases/mei/access")).status(),
    204,
  );
  if (
    process.env.POLARIS_V2_REHEARSAL &&
    process.env.V2_OWNED_REHEARSAL === process.env.POLARIS_V2_REHEARSAL
  ) {
    await verifyActiveGrant(reviewer, sam, mei, captureRehearsal);
  } else {
    await button(mei, "Remove Sam").click();
    await mei.getByText("Access removed").waitFor();
    await reviewer.reload();
    await reviewer.getByLabel("Applicant").selectOption("sam");
    await button(reviewer, "Withdraw approval").click();
  }
  console.log("Keyboard case switch and navigator isolation passed");
}
try {
  if (
    process.env.POLARIS_V2_REHEARSAL &&
    process.env.V2_OWNED_REHEARSAL === process.env.POLARIS_V2_REHEARSAL
  )
    await sessionDemo(browser, profile);
  await run(true);
  await run(false);
  await drill();
} finally {
  await browser.close();
}
