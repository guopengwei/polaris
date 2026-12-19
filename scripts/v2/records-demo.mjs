import assert from "node:assert/strict";
import { chromium } from "@playwright/test";
import { check } from "./check-page.mjs";
import {
  exerciseStops,
  interruptDictation,
  mockDictation,
  reviewCopy,
} from "./companion-demo.mjs";
import { applyForDrill } from "./credential-demo.mjs";
import { compareGuides } from "./guide-sharing-demo.mjs";
import { fixtureOrigin } from "./local-state.mjs";
import { verifyPhysicianReplies } from "./physician-replies-demo.mjs";
import {
  reviewPreparation,
  reviewQuestion,
  visitRollover,
} from "./visit-calendar-demo.mjs";
import { addCredit, inspectWallet } from "./wallet-demo.mjs";

const base = fixtureOrigin;
const browser = await chromium.launch({
  executablePath: process.env.BROWSER_BIN,
});
try {
  const patientContext = await browser.newContext();
  const page = await patientContext.newPage();
  page.setDefaultTimeout(10000);
  await mockDictation(page);
  await page.goto(base);
  await page.getByText("Mei", { exact: true }).click();
  await page.goto(base + "/settings");
  const allow = page.getByRole("button", { name: "Allow simulated alerts" });
  const alreadyEnabled = !(await allow.count());
  if (!alreadyEnabled) await allow.click();
  await page
    .getByRole("button", { name: "Turn off simulated alerts" })
    .waitFor();
  await page.goto(base + "/cases/mei/plan");
  const goal = "Dinner together " + crypto.randomUUID().slice(0, 6);
  await page.getByRole("textbox").first().fill(goal);
  await page.getByRole("button", { name: "Save entry" }).click();
  await page.getByText(goal).waitFor();
  const recall = page.getByLabel("Visit recall");
  const consent = page.getByLabel(/Allow one on-device/);
  const dictate = page.getByRole("button", { name: "Dictate" });
  assert.ok(await dictate.isDisabled());
  await consent.check();
  await dictate.click();
  await page.getByText(/Dictation unavailable/).waitFor();
  await recall.fill("Unsaved recall");
  await page.getByRole("button", { name: "Discard", exact: true }).click();
  assert.equal(await recall.inputValue(), "");
  assert.equal(await page.getByText(/Dictation unavailable/).count(), 0);
  assert(!(await consent.isChecked()));
  await recall.fill("I cannot breathe");
  await page.getByRole("alert").first().waitFor();
  await recall.fill("");
  await consent.check();
  await dictate.click();
  await page.waitForFunction(() =>
    [...document.querySelectorAll("textarea")].some(
      (t) => t.value === "Call at 5 pm",
    ),
  );
  await recall.fill("Call at 3 pm");
  await page.getByLabel(/I checked the wording/).check();
  await page.getByRole("button", { name: "Preview draft" }).click();
  await page
    .getByRole("blockquote")
    .getByText("Call at 3 pm")
    .or(page.getByRole("blockquote").filter({ hasText: "Call at 3 pm" }))
    .first()
    .waitFor();
  await page.reload();
  assert.equal(await recall.inputValue(), "");
  assert.equal(await page.getByText("Call at 3 pm").count(), 0);
  console.log(
    "Denied dictation, urgent fallback and corrected private draft passed",
  );

  await interruptDictation(page);
  await exerciseStops(browser, patientContext);
  const remembered = "Private visit note " + crypto.randomUUID().slice(0, 8);
  await recall.fill(remembered);
  await page.getByLabel(/I checked the wording/).check();
  await page.getByRole("button", { name: "Preview draft" }).click();
  const keep = page.getByRole("button", { name: "Save to private history" });
  await page.route(
    "**/api/cases/mei/actions",
    async (route) => {
      await route.fetch();
      await route.abort();
    },
    { times: 1 },
  );
  await keep.click();
  await page.getByText(/Couldn’t confirm/).waitFor();
  // Let the original commit reach the tab before retrying the lost response.
  await page.getByText("Private companion history", { exact: true }).waitFor();
  await keep.click();
  await page.getByText("Saved to private history", { exact: true }).waitFor();
  await page.reload();
  const history = page.getByText("Private companion history", { exact: true });
  await history.click();
  await page.getByText(remembered, { exact: true }).waitFor();
  assert.equal(await page.getByText(remembered, { exact: true }).count(), 1);
  assert.equal(
    await page.getByRole("article").filter({ hasText: remembered }).count(),
    0,
  );
  await page.getByLabel(/Remove all saved exchanges/).check();
  await page.getByRole("button", { name: "Clear private history" }).click();
  await page.getByText("Private history cleared", { exact: true }).waitFor();
  await page.reload();
  assert.equal(await page.getByText(remembered, { exact: true }).count(), 0);
  console.log(
    "Private save after a lost response, reload and confirmed clear passed",
  );

  const entry = page.getByRole("combobox", { name: "Entry" });
  const selectedTreatment = "Shared cycle " + crypto.randomUUID().slice(0, 6);
  const unsharedTreatment = "Private cycle " + crypto.randomUUID().slice(0, 6);
  for (const note of [selectedTreatment, unsharedTreatment]) {
    await entry.selectOption("context");
    await page.getByRole("textbox", { name: "Treatment history" }).fill(note);
    await page
      .getByRole("combobox", { name: "Phase", exact: true })
      .selectOption("active");
    await page.locator('input[name="date"]').fill("2026-12-16");
    await page
      .getByLabel("Treatment intent as discussed")
      .fill("Reported intent");
    await page.getByLabel("Regimen, if known").fill("Sample regimen");
    await page.getByLabel("Cycle, if known").fill("2");
    await page.getByLabel("Also receiving palliative support").check();
    await page.getByRole("button", { name: "Save entry" }).click();
    await page.getByRole("article").filter({ hasText: note }).waitFor();
  }
  const question =
    "Can we plan around dinner? " + crypto.randomUUID().slice(0, 6);
  await entry.selectOption("question");
  await page.getByRole("textbox").first().fill(question);
  await page.getByRole("button", { name: "Save entry" }).click();
  await page
    .getByRole("status")
    .filter({ hasText: "Saved privately" })
    .waitFor();
  await page.getByRole("article").filter({ hasText: question }).waitFor();
  await entry.selectOption("visit");
  const visit = "Clinic visit " + crypto.randomUUID().slice(0, 6);
  const initialTitle = "Original " + crypto.randomUUID().slice(0, 8);
  const initialDate = new Date(Date.now() + 65 * 86400000).toISOString();
  const calendar = page.getByRole("region", { name: /Visit calendar/ });
  const month = calendar.getByRole("combobox");
  await page.getByRole("textbox").first().fill(initialTitle);
  await page
    .getByLabel(/Local date and time/)
    .fill(initialDate.slice(0, 10) + "T12:30");
  await page.getByRole("button", { name: "Save entry" }).click();
  const oldVisit = page.getByRole("article").filter({ hasText: initialTitle });
  await oldVisit.waitFor();
  await month.selectOption(initialDate.slice(0, 7));
  const previous = calendar.getByRole("link", {
    name: new RegExp(initialTitle),
  });
  await previous.focus();
  await page.keyboard.press("Enter");
  await page.locator("article:focus").waitFor();
  assert.equal(
    await oldVisit.evaluate((node) => node === document.activeElement),
    true,
  );
  await oldVisit.getByRole("button", { name: "Reschedule" }).click();
  await page.locator("textarea:focus").fill(visit);
  const date = new Date(Date.now() + 86400000);
  await page
    .getByLabel(/Local date and time/)
    .fill(date.toISOString().slice(0, 10) + "T15:30");
  await page.getByRole("button", { name: "Save entry" }).click();
  await page
    .getByRole("status")
    .filter({ hasText: "Saved privately" })
    .waitFor();
  const visitRow = page.getByRole("article").filter({ hasText: visit });
  await oldVisit.getByText("Replaced").waitFor();
  await month.selectOption(date.toISOString().slice(0, 7));
  const scheduled = calendar.getByRole("link", { name: new RegExp(visit) });
  await scheduled.waitFor();
  const anchor = "#" + (await visitRow.getAttribute("id"));
  assert.equal(await scheduled.getAttribute("href"), anchor);
  assert.equal(await previous.count(), 0);
  if (
    process.env.POLARIS_V2_REHEARSAL &&
    process.env.V2_OWNED_REHEARSAL === process.env.POLARIS_V2_REHEARSAL
  ) {
    assert.equal(
      await month.locator(`option[value="${initialDate.slice(0, 7)}"]`).count(),
      0,
    );
    await calendar.screenshot({ path: "test-results/care-space-calendar.png" });
  }
  console.log(
    "Private visit calendar, keyboard navigation and rescheduling passed",
  );
  await visitRow
    .getByRole("button", { name: "Simulate a reminder now" })
    .click();
  await visitRow.getByText("Reminder simulated. No email sent.").waitFor();
  if (!alreadyEnabled) {
    await page.goto(base + "/settings");
    await page
      .getByRole("button", { name: "Turn off simulated alerts" })
      .click();
    await allow.waitFor();
  }
  console.log("Opt-in reminder receipt for a late booking passed");
  await page.goto(base + "/cases/mei");
  if (process.env.POLARIS_V2_REHEARSAL) {
    assert.equal(
      await page.getByRole("link", { name: "Next visit" }).getAttribute("href"),
      "/cases/mei/plan" + anchor,
    );
    assert.equal(await page.getByText(initialTitle).count(), 0);
  }
  await page.getByText("Prepare for this visit").click();
  await page.getByText(question).waitFor();
  await reviewPreparation(browser, page);
  console.log("Private visit preview passed");
  await page.goto(base + "/cases/mei/records");
  const personal = "Personal sample " + crypto.randomUUID().slice(0, 8);
  const basis = page.getByLabel("Basis for my choice");
  const reviewedChoice = page.getByLabel("I reviewed this choice");
  const saveChoice = page.getByRole("button", { name: "Save choice" });
  await basis.selectOption("personal");
  await page.getByLabel("Condition in my own words").fill(personal);
  await reviewedChoice.check();
  await saveChoice.click();
  await page.locator("strong").filter({ hasText: personal }).waitFor();
  await page.reload();
  await page.locator("strong").filter({ hasText: personal }).waitFor();
  await page.getByRole("button", { name: "Create link" }).click();
  const link = await page.getByLabel("Copy link").inputValue();
  const { pathname, hash } = new URL(link);
  assert.match(pathname, /^\/upload\/[0-9a-f-]{36}$/);
  assert.equal(hash.length, 73);
  const guestContext = await browser.newContext({
    viewport: { width: 375, height: 900 },
  });
  const guest = await guestContext.newPage();
  let leak = false;
  guestContext.on("request", (r) => {
    if (
      r.url().includes(hash.slice(1)) ||
      JSON.stringify(r.headers()).includes(hash.slice(1))
    )
      leak = true;
  });
  const visibleURL = base + pathname;
  const landing = await guest.goto(visibleURL);
  assert.equal(landing.headers()["referrer-policy"], "no-referrer");
  await guest.getByText(/Open the complete link/).waitFor();
  assert.equal(await guest.locator("input[type=file]").count(), 0);
  assert(!(await guest.content()).includes("Mei"));
  await guest.goto(link);
  await guest.waitForURL(visibleURL);
  await guest.getByLabel(/Sample file/).waitFor();
  assert(!(await guest.content()).includes(hash.slice(1)));
  const direct = await guestContext.newPage();
  await direct.goto(link);
  await direct.waitForURL(visibleURL);
  await direct.getByLabel(/Sample file/).waitFor();
  await direct.close();
  assert.equal((await guest.request.get(base + "/cases/mei")).status(), 401);
  await guest.getByLabel(/Sample file/).setInputFiles({
    name: "submission.txt",
    mimeType: "text/plain",
    buffer: Buffer.from("Upload only"),
  });
  for (const lang of ["ar", "zh", "en"]) {
    await guest.locator("header select").selectOption(lang);
    await guest.locator(`html[lang="${lang}"]`).waitFor();
    assert.equal(
      await guest.locator("input[type=file]").evaluate((e) => e.files.length),
      1,
    );
    assert.equal(guest.url(), visibleURL);
    await check(guest);
  }
  await guest.getByRole("button", { name: "Submit" }).click();
  await guest.getByText("File received").waitFor();
  assert(!leak);
  await guest.reload();
  await guest.getByText(/Open the complete link/).waitFor();
  assert.equal(await guest.locator("input[type=file]").count(), 0);
  await guestContext.close();
  console.log(
    "Upload-only guest, private proof, path alone and language changes passed",
  );
  const quote = "Sample report 中文 العربية " + crypto.randomUUID().slice(0, 8);
  const prefix =
    "📎 Earlier section. " +
    quote +
    "\r\n🧾 Sample collected 2026-11-11. Report 令和8年11月14日. ";
  const bytes = Buffer.from(prefix + quote);
  const offset = Array.from(prefix).length;
  const location =
    "Characters in extracted text " +
    (offset + 1) +
    "–" +
    (offset + Array.from(quote).length);
  await page.getByLabel("Sample file").setInputFiles({
    name: "fixture.txt",
    mimeType: "text/plain",
    buffer: bytes,
  });
  await page.getByRole("button", { name: "Upload" }).click();
  const source = page.getByRole("blockquote").filter({ hasText: quote });
  await source.waitFor();
  const record = page.locator("section").filter({ has: source }).last();
  const download = await record.getByRole("link").getAttribute("href");
  assert.deepEqual(
    await (await page.request.get(base + download)).body(),
    bytes,
  );
  const reportDate = record.getByLabel("Report date");
  assert.equal(await reportDate.inputValue(), "2026-11-14");
  await record
    .getByLabel("Dates in the original")
    .selectOption({ label: "令和8年11月14日 · 2026-11-14" });
  assert.equal(await reportDate.inputValue(), "2026-11-14");
  const field = record.getByLabel("Exact excerpt");
  const match = record.getByLabel(/Match in record/);
  const confirmExcerpt = record.getByRole("button", {
    name: "Confirm excerpt",
  });
  await field.fill(quote);
  assert(await confirmExcerpt.isDisabled());
  await match.selectOption("1");
  await field.fill(quote + "x");
  assert(await confirmExcerpt.isDisabled());
  await field.fill(quote);
  assert(await confirmExcerpt.isDisabled());
  await match.selectOption("2");
  await record.getByRole("button", { name: "Show in record" }).click();
  assert.equal(await source.locator("mark").textContent(), quote);
  await record.getByText(location).waitFor();
  await page.setViewportSize({ width: 375, height: 900 });
  await check(page);
  if (process.env.POLARIS_V2_REHEARSAL)
    await record.screenshot({ path: "test-results/care-space-excerpt.png" });
  await page.setViewportSize({ width: 1280, height: 900 });
  await confirmExcerpt.click();
  await record.getByText("Patient confirmed").waitFor();
  assert.equal(await match.inputValue(), "2");
  console.log(
    "Repeated excerpt selection, edit reset and restored Unicode position passed",
  );
  await record.getByText("Review history").click();
  await record.getByText("令和8年11月14日", { exact: true }).waitFor();
  await record.getByText("Review history").click();
  console.log(
    "Mixed-calendar source selection and preserved original date passed",
  );
  const fromRecord = await basis
    .locator("option")
    .filter({ hasText: quote })
    .getAttribute("value");
  await page.goto(base + "/cases/mei");
  await page.getByText("Prepare for this visit").click();
  await page.locator(`a[href$="#decision-${fromRecord}"]`).click();
  await record.locator("h3:target").waitFor();
  await record.getByText("Patient confirmed", { exact: true }).waitFor();
  console.log("Private visit preview opened the reviewed decision");
  await basis.selectOption(fromRecord);
  const condition = page.getByLabel("Copy the exact condition wording above");
  await condition.fill("Outside the quote");
  assert(await reviewedChoice.isDisabled());
  await condition.fill("中文");
  await reviewedChoice.check();
  await condition.fill("中文 العربية");
  assert(!(await reviewedChoice.isChecked()));
  await reviewedChoice.check();
  await saveChoice.click();
  await page.locator("strong").filter({ hasText: "中文 العربية" }).waitFor();
  const physicianContext = await browser.newContext();
  const physician = await physicianContext.newPage();
  const reviewer = await browser.newPage();
  for (const [who, name] of [
    [physician, "Uma"],
    [reviewer, "Reviewer"],
  ]) {
    who.setDefaultTimeout(10000);
    await who.goto(base);
    await who.getByText(name, { exact: true }).click();
    await who.waitForURL(base + "/inbox");
  }
  await applyForDrill(physician);
  await reviewer.reload();
  await reviewer.getByLabel("Applicant").selectOption("uma");
  await reviewer.getByText("Approve for one hour").click();
  await page.goto(base + "/cases/mei/circle");
  const remove = page.getByRole("button", { name: "Remove Uma" });
  if (await remove.count()) {
    await remove.click();
    await page.getByText("Access removed").waitFor();
  }
  await physician.reload();
  const accept = physician.getByText(/Accept · Physician drill/);
  if (!(await accept.count())) {
    await page.getByLabel("Invite someone").selectOption("uma@example.test");
    await page.getByLabel("Access").selectOption("physician");
    await page.getByRole("button", { name: "Invite", exact: true }).click();
    await page.getByText("Invitation saved in their inbox").waitFor();
    await physician.reload();
  }
  await accept.click();
  await physician.waitForURL(base + "/cases/mei");
  await page.goto(base + "/cases/mei/records");
  const brief = [
    ["My goal", "Be home for dinner"],
    ["Since my last visit", "Two sample visits"],
    ["Current treatment", "Sample cycle 2"],
    ["What is unclear", "Visit time unknown"],
    ["Open follow-up", "Call home nurse"],
    ["My question", "Can we move the visit?"],
  ];
  await record.getByLabel("Include a patient brief for Uma").check();
  for (const [label, value] of brief)
    await record.getByLabel(label, { exact: true }).fill(value);
  const briefConsent = record.getByLabel("I reviewed this brief for Uma");
  await briefConsent.check();
  await record
    .getByLabel("My goal", { exact: true })
    .fill("Updated preference");
  assert.equal(await briefConsent.isChecked(), false);
  await record.getByLabel("My goal", { exact: true }).fill(brief[0][1]);
  await briefConsent.check();
  await record
    .getByRole("checkbox", { name: new RegExp(selectedTreatment) })
    .check();
  assert.equal(await briefConsent.isChecked(), false);
  await briefConsent.check();
  await record
    .getByRole("button", { name: "Share original, excerpt and brief with Uma" })
    .click();
  await physician.getByText(quote, { exact: true }).waitFor();
  await physician.getByText(location).waitFor();
  for (const [, value] of brief)
    await physician.getByText(value, { exact: true }).waitFor();
  assert(!(await physician.content()).includes(personal));
  console.log("Physician Today brief and linked excerpt passed");
  await physician
    .getByRole("link", { name: "View shared treatment history" })
    .click();
  const cycle = physician
    .getByRole("article")
    .filter({ hasText: selectedTreatment });
  await cycle.getByText(/Sample regimen/).waitFor();
  assert.match(await cycle.innerText(), /Cycle 2/);
  assert.match(await cycle.innerText(), /With palliative support/);
  assert(!(await physician.content()).includes(unsharedTreatment));
  await physician.setViewportSize({ width: 375, height: 900 });
  await check(physician);
  if (
    process.env.POLARIS_V2_REHEARSAL &&
    process.env.V2_OWNED_REHEARSAL === process.env.POLARIS_V2_REHEARSAL
  )
    await physician.screenshot({
      path: "test-results/care-space-treatment.png",
      fullPage: true,
    });
  await physician.setViewportSize({ width: 1024, height: 900 });
  await page.goto(base + "/cases/mei/plan");
  await page
    .getByRole("article")
    .filter({ hasText: selectedTreatment })
    .getByText("Shared for review with Uma")
    .waitFor();
  assert(
    !(
      await page
        .getByRole("article")
        .filter({ hasText: unsharedTreatment })
        .innerText()
    ).includes("Uma"),
  );
  await page.goto(base + "/cases/mei/records");
  console.log(
    "Patient-selected treatment history, physician scope and mobile layout passed",
  );
  await physician.goto(base + "/inbox");
  assert(!(await physician.content()).includes(quote));
  await physician.getByRole("link", { name: /Mei · Inspect source/ }).click();
  await physician
    .locator("article:target")
    .filter({ hasText: quote })
    .waitFor();
  const event = physician.waitForEvent("download");
  await physician.getByText("Inspect original").click();
  const original = await event;
  assert.equal(await original.failure(), null);
  await physician.getByLabel(/I inspected/).check();
  await physician.goto(base + "/inbox");
  await physician.getByRole("link", { name: /Mei · Review and reply/ }).click();
  await physician.getByLabel(/I inspected/).check();
  const reply = "Reviewed sample " + crypto.randomUUID().slice(0, 6);
  await physician.getByLabel(/Reviewed reply/).fill(reply);
  await physician.getByText("Attest and share reply").click();
  await record.getByText(reply).waitFor();
  await physician.goto(base + "/inbox");
  assert.equal(
    await physician
      .getByRole("link", { name: /Mei · (Inspect source|Review and reply)/ })
      .count(),
    0,
  );
  await physician.goto(base + "/cases/mei/records");
  console.log("Physician inbox, inspection and attestation passed");
  await record.getByText("Stop sharing this source with Uma").click();
  await page.setViewportSize({ width: 375, height: 900 });
  await check(page);
  const confirmStop = record.getByRole("button", {
    name: "Confirm stop sharing",
  });
  if (
    process.env.POLARIS_V2_REHEARSAL &&
    process.env.V2_OWNED_REHEARSAL === process.env.POLARIS_V2_REHEARSAL
  )
    await record
      .getByRole("article")
      .filter({
        has: page.getByRole("button", { name: "Confirm stop sharing" }),
      })
      .screenshot({ path: "test-results/care-space-source-privacy.png" });
  await confirmStop.click();
  await record.getByText(/Sharing stopped. Review the source/).waitFor();
  await physician.getByText("No shared sources.").waitFor();
  await record.getByText(reply).waitFor();
  assert(!(await physician.content()).includes(brief[0][1]));
  await physician.goto(base + "/cases/mei/plan");
  await physician.getByText("No plan entries shared.").waitFor();
  await physician.goto(base + "/cases/mei/records");
  await page.setViewportSize({ width: 1280, height: 900 });
  const include = record.getByLabel("Include a patient brief for Uma");
  assert.equal(await include.isChecked(), false);
  await include.check();
  assert.equal(
    await record.getByLabel("My goal", { exact: true }).inputValue(),
    "",
  );
  const historyChoice = record.getByRole("checkbox", {
    name: new RegExp(selectedTreatment),
  });
  assert.equal(await historyChoice.isChecked(), false);
  await historyChoice.check();
  await briefConsent.check();
  await record
    .getByRole("button", { name: "Share original, excerpt and brief with Uma" })
    .click();
  await physician.getByText(quote, { exact: true }).waitFor();
  assert(!(await physician.content()).includes(brief[0][1]));
  assert(!(await physician.content()).includes(reply));
  await physician.goto(base + "/inbox");
  await physician.getByRole("link", { name: /Mei · Inspect source/ }).click();
  await physician.getByText(quote, { exact: true }).waitFor();
  console.log(
    "Source stop retained the patient reply and required a fresh physician inspection",
  );
  const checkPriorReplies = await verifyPhysicianReplies(
    page,
    physician,
    record,
    reply,
  );

  await page.goto(base + "/cases/mei/insights");
  await addCredit(page);
  if (
    !(await page
      .getByText("A guide for these sources is already listed.")
      .count())
  )
    await page.getByText(/Create guide/).click();
  await page.getByText(quote, { exact: true }).first().waitFor();
  const exact = await page
    .locator("section")
    .filter({ hasText: quote })
    .last()
    .getByRole("link")
    .first()
    .getAttribute("href");
  await page.goto(base + exact);
  await page.getByText(quote, { exact: true }).waitFor();
  await page.getByText(location).waitFor();
  await page.getByText("Source revision 2").waitFor();
  const omissions = await page
    .getByText(/Records excluded at the time of review/)
    .innerText();
  assert.match(omissions, / · \d+$/);
  const reviewLink = page.getByRole("link", { name: "See source in Records" });
  assert.equal(
    await reviewLink.getAttribute("href"),
    "/cases/mei/records#decision-" + fromRecord,
  );
  await page.setViewportSize({ width: 375, height: 900 });
  await check(page);
  if (process.env.POLARIS_V2_REHEARSAL)
    await page.screenshot({
      path: "test-results/care-space-guide.png",
      fullPage: true,
    });
  await page.setViewportSize({ width: 1280, height: 900 });
  await reviewLink.click();
  await record.locator("h3:target").waitFor();
  assert.equal(await match.inputValue(), "2");
  await page.goto(base + exact);
  const pdf = await page.getByText("Download PDF").getAttribute("href");
  const bytesPdf = await (await page.request.get(base + pdf)).body();
  assert.equal(bytesPdf.subarray(0, 5).toString(), "%PDF-");
  console.log("Mixed-script PDF bytes", bytesPdf.length);
  const { getDocument } = await import("pdfjs-dist/legacy/build/pdf.mjs");
  const report = await getDocument({
    data: new Uint8Array(bytesPdf),
    useSystemFonts: true,
  }).promise;
  try {
    const pieces = [];
    for (let i = 1; i <= report.numPages; i++) {
      const content = await (await report.getPage(i)).getTextContent();
      for (const item of content.items)
        if ("str" in item) pieces.push(item.str);
    }
    const full = pieces.join("").replace(/\s/g, "");
    for (const label of [
      location,
      omissions,
      "Source revision 2",
      "Only the excerpts were confirmed",
    ])
      assert(
        full.includes(label.replace(/\s/g, "")),
        "Missing PDF disclosure " + label,
      );
    assert(!full.includes("Earliersection"));
  } finally {
    await report.destroy();
  }
  console.log(
    "Selected position, review link, omitted records and PDF readback passed",
  );
  await page.getByText("Compare languages", { exact: true }).click();
  await page.getByRole("button", { name: "Compare in · 中文" }).click();
  const translated = quote.replace("Sample report", "示例报告");
  await page.getByText(translated, { exact: true }).waitFor();
  await page
    .getByRole("button", { name: "I compared the wording, numbers and units" })
    .click();
  await page.getByText("Reviewed by you").waitFor();
  assert.deepEqual(await (await page.request.get(base + pdf)).body(), bytesPdf);
  console.log(
    "Independent translated excerpt, review and unchanged PDF passed",
  );
  await page.goto(base + "/cases/mei/records");
  const later = "Later record " + crypto.randomUUID().slice(0, 8);
  await page.getByLabel("Sample file").setInputFiles({
    name: "later.txt",
    mimeType: "text/plain",
    buffer: Buffer.from("Date 2026-11-17. " + later),
  });
  await page.getByRole("button", { name: "Upload", exact: true }).click();
  const addition = page.locator("section").filter({ hasText: later }).last();
  await addition.getByLabel("Report date").fill("2026-11-17");
  await addition.getByLabel("Exact excerpt").fill(later);
  await addition.getByRole("button", { name: "Confirm excerpt" }).click();
  await addition.getByText("Patient confirmed").waitFor();
  await page.goto(base + exact);
  await page.getByText(/Earlier guide/).waitFor();
  await page.getByText(omissions, { exact: true }).waitFor();
  await page.getByText(location).waitFor();
  await page.getByText(quote, { exact: true }).waitFor();
  assert(!(await page.content()).includes(later));
  assert(!(await page.content()).includes(translated));
  assert.equal((await page.request.get(base + pdf)).status(), 404);
  assert.equal(
    await page.getByText(/Create guide|Compare languages|Download PDF/).count(),
    0,
  );
  await page.getByText("All guides", { exact: true }).click();
  await page.getByText(later, { exact: true }).waitFor();
  await page.getByRole("link", { name: "Download PDF" }).waitFor();
  console.log(
    "Authorized guide history, withheld derivatives and free replacement passed",
  );
  if (
    process.env.POLARIS_V2_REHEARSAL &&
    process.env.V2_OWNED_REHEARSAL === process.env.POLARIS_V2_REHEARSAL
  ) {
    await inspectWallet(page, "captured", quote);
    await inspectWallet(physician, "empty", quote);
    // The second tab cycled the account language. Reopen the English
    // history before the next drill, independently of background refresh.
    await page.goto(base + "/cases/mei/insights");
    await page.locator('html[lang="en"] header select:enabled').waitFor();
    await compareGuides(page, physician, {
      quote,
      later,
      exact,
      translated,
      addition,
    });
  }
  await page.goto(base + "/cases/mei/records");
  await record.getByRole("button", { name: "Withdraw excerpt" }).click();
  await record.getByText("Withdrawn").waitFor();
  await checkPriorReplies();
  await page.getByText(/The source changed/).waitFor();
  await page.getByText("Selection history").click();
  await page.getByText(personal, { exact: true }).waitFor();
  console.log("Private condition history, exact source and withdrawal passed");
  await physician.getByText("No shared sources.").waitFor();
  await physician.goto(base + "/cases/mei/plan");
  await physician.getByText("No plan entries shared.").waitFor();
  assert(!(await physician.content()).includes(selectedTreatment));
  console.log("Withdrawing the source removed its shared history");
  await physicianContext.close();
  await reviewer.close();
  await page.goto(base + "/cases/mei/circle");
  await remove.click();
  await page.getByText("Access removed").waitFor();
  await page.goto(base + exact);
  await page.getByText("Evidence changed").waitFor();
  assert.equal((await page.request.get(base + pdf)).status(), 404);
  assert.equal(await page.getByText(quote, { exact: true }).count(), 0);
  assert(!(await page.content()).includes(translated));
  console.log("Care Plan, source, review and withdrawal passed");
  const helper = await browser.newPage();
  helper.setDefaultTimeout(12000);
  await page.goto(base + "/cases/mei/circle");
  await page.getByRole("combobox", { name: "Access" }).selectOption("manage");
  await page.getByRole("button", { name: "Invite", exact: true }).click();
  await page.getByText("Invitation saved in their inbox").waitFor();
  await helper.goto(base);
  await helper.getByText("Lin", { exact: true }).click();
  await helper.getByText("Accept · Manage").click();
  await helper.waitForURL("**/cases/mei");
  // A role change closes an existing View socket. Wait for its
  // on-open refresh so confirmation cannot precede the handshake.
  const connected = helper.waitForResponse(
    (response) =>
      new URL(response.url()).pathname === "/cases/mei/records.data" &&
      response.ok(),
  );
  await helper.goto(base + "/cases/mei/records");
  await connected;
  assert.equal(await helper.getByLabel("Sample file").count(), 0);
  await page.getByText("Confirm Manage", { exact: true }).click();
  await helper.waitForURL("**/inbox");
  await helper.goto(base + "/cases/mei/records");
  assert.equal(
    await helper.getByText("Download original", { exact: false }).count(),
    0,
  );
  const sample = "Helper source " + crypto.randomUUID().slice(0, 8);
  await helper.getByLabel("Sample file").setInputFiles({
    name: "fixture.txt",
    mimeType: "text/plain",
    buffer: Buffer.from("Prior " + sample + "\nCurrent " + sample),
  });
  await helper.getByRole("button", { name: "Upload", exact: true }).click();
  await helper.waitForFunction(
    () => document.querySelector("input[type=file]").files.length === 0,
  );
  await page.goto(base + "/cases/mei/records");
  const delegated = page.locator("section").filter({ hasText: sample }).last();
  await delegated
    .getByRole("button", { name: /allow one review by Lin/ })
    .click();
  await helper.getByRole("blockquote").filter({ hasText: sample }).waitFor();
  assert(!(await helper.content()).includes(quote));
  assert(!(await helper.content()).includes(personal));
  await helper.goto(base + "/inbox");
  assert(!(await helper.content()).includes(sample));
  // Pause the client bundle on a deep link. The original should remain
  // readable, but React must own the date and excerpt before they accept edits.
  const scripts = Promise.withResolvers();
  await helper.route("**/assets/*.js", async (route) => {
    await scripts.promise;
    await route.continue();
  });
  const openAssignment = helper
    .getByRole("link", { name: /Mei · Check excerpt/ })
    .click();
  try {
    await helper.getByRole("blockquote").filter({ hasText: sample }).waitFor();
    assert(await helper.getByLabel("Report date").isDisabled());
    assert(await helper.getByLabel("Exact excerpt").isDisabled());
    assert(await helper.getByText("Confirm excerpt").isDisabled());
  } finally {
    scripts.resolve();
    await openAssignment;
    await helper.unroute("**/assets/*.js");
  }
  await helper.getByText(/Last sync \d/).waitFor();
  await helper.locator("section:target").filter({ hasText: sample }).waitFor();
  console.log("Slow-load record review protected before hydration");
  const assignedUrl = await helper
    .getByRole("link", { name: /Download original/ })
    .getAttribute("href");
  const helperDate = helper.getByLabel("Report date");
  await helperDate.fill("2026-11-13");
  await helper.getByLabel("Exact excerpt").fill(sample);
  assert(await helper.getByText("Confirm excerpt").isDisabled());
  await helper.getByLabel(/Match in record/).selectOption("2");
  assert.equal(await helperDate.inputValue(), "2026-11-13");
  const reviewReceipt = helper.waitForResponse(
    (r) =>
      r.url() === base + "/api/cases/mei/actions" &&
      r.request().method() === "POST" &&
      r.request().postDataJSON()?.input?.kind === "review",
  );
  await helper.getByText("Confirm excerpt").click();
  const receipt = await reviewReceipt;
  const submitted = receipt.request().postDataJSON().input;
  assert.equal(receipt.status(), 200);
  assert.equal(submitted.date, "2026-11-13");
  assert.equal(submitted.quote, sample);
  assert.equal(
    submitted.quoteStart,
    Array.from("Prior " + sample + "\nCurrent ").length,
  );
  await delegated.getByText("Helper confirmed").waitFor();
  assert.equal((await helper.request.get(base + assignedUrl)).status(), 404);
  await reviewCopy(page, helper, remembered);
  await reviewQuestion(page, helper, question);
  await page.goto(base + "/cases/mei/circle");
  await page.getByRole("button", { name: /Change to View · Lin/ }).click();
  await helper.waitForURL("**/inbox");
  await page.getByText("Remove Lin", { exact: true }).click();
  await page.getByText("Access removed").waitFor();
  await helper.close();
  console.log("Pending Manage, one-revision review and downgrade passed");
  await visitRollover(browser);
} finally {
  await browser.close();
}
