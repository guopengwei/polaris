import assert from "node:assert/strict";
import { chromium } from "@playwright/test";
import { check } from "./check-page.mjs";
import { fixtureOrigin as base } from "./local-state.mjs";
import { viewHeaders } from "./session-demo.mjs";
import { inspectWallet } from "./wallet-demo.mjs";

assert(process.env.POLARIS_V2_REHEARSAL);
const browser = await chromium.launch({
  executablePath: process.env.BROWSER_BIN,
});
const button = (page, name) => page.getByRole("button", { name, exact: true });
async function profile(name) {
  const context = await browser.newContext({
    viewport: { width: 375, height: 900 },
    reducedMotion: "reduce",
  });
  const page = await context.newPage();
  page.setDefaultTimeout(15000);
  await page.goto(base);
  await page.getByText(name, { exact: true }).click();
  await page.waitForSelector("main h1");
  return page;
}
try {
  const ops = await profile("Operator");
  const patient = await profile("Ari");
  const inspector = await profile("Inspector");
  const recovery = base + "/admin/recovery";
  for (const other of [inspector, patient]) {
    assert.equal((await other.request.get(recovery)).status(), 403);
    assert.equal(
      (
        await other.request.post(recovery, {
          headers: await viewHeaders(other),
          form: { ticket: crypto.randomUUID() },
        })
      ).status(),
      403,
    );
  }
  assert.equal((await ops.request.get(base + "/admin/health")).status(), 403);
  assert.equal((await ops.request.get(base + "/cases/ari")).status(), 404);
  await ops.getByRole("link", { name: "Guide recovery" }).click();
  await ops.getByText("No active requests").waitFor();
  await patient.goto(base + "/cases/ari/circle");
  await patient
    .getByRole("combobox", { name: "Access" })
    .selectOption("manage");
  await button(patient, "Invite").click();
  await patient.getByText("Invitation saved in their inbox").waitFor();
  const helper = await profile("Lin");
  // A role change closes an existing View socket. Wait for its
  // on-open refresh so confirmation cannot precede the handshake.
  const connected = helper.waitForResponse(
    (response) =>
      new URL(response.url()).pathname === "/cases/ari.data" && response.ok(),
  );
  await helper.getByText("Accept · Manage").click();
  await connected;
  await helper.waitForURL("**/cases/ari");
  await patient.getByText("Confirm Manage", { exact: true }).click();
  await helper.waitForURL("**/inbox");
  await helper.goto(base + "/cases/ari/insights");
  await helper.getByText("Free retries", { exact: true }).waitFor();
  const assigned = helper.getByRole("button", { name: /Retry Care Guide/ });
  assert.equal(await assigned.count(), 0);
  await patient.goto(base + "/cases/ari/insights");
  await patient.getByText("Guide timed out. No charge.").waitFor();
  await patient.getByText("A free retry is available below.").waitFor();
  await button(patient, "Retry for free").waitFor();
  assert.equal(
    await patient
      .getByRole("button", { name: /Create guide|Add one simulated credit/ })
      .count(),
    0,
  );
  await patient.getByText(/Simulated credits · 1/).waitFor();
  const ask = async () => {
    const choice = button(
      patient,
      "Allow Operator one free retry for 15 minutes",
    );
    if (!(await choice.isVisible()))
      await patient.getByText("Get help with this retry").click();
    await choice.click();
    await button(patient, "Withdraw retry permission").waitFor();
    await ops.goto(recovery);
    const submit = button(ops, "Retry guide");
    await submit.waitFor();
    const id = await submit.getAttribute("value");
    assert(id);
    assert((await patient.innerText("main")).includes(id.slice(0, 8)));
    for (const text of [
      "Ari",
      "Private rehearsal excerpt",
      "Simulated credits",
      "/cases/ari",
      "ari@example.test",
    ])
      assert(!(await ops.content()).includes(text));
    return id;
  };
  await button(
    patient,
    "Allow a free retry without sharing results with Lin",
  ).click();
  await assigned.waitFor({ timeout: 10000 });
  const privateDetails = [
    "Private rehearsal excerpt",
    "Simulated credits",
    "Download PDF",
    "Operator can retry",
  ];
  const checkHelper = async () => {
    const html = await helper.content();
    for (const text of privateDetails) assert(!html.includes(text));
  };
  await checkHelper();
  const first = await ask();
  await button(patient, "Withdraw retry permission").click();
  await patient.getByText("Get help with this retry").waitFor();
  await button(ops, "Retry guide").click();
  await ops.getByText("This request is no longer available.").waitFor();
  const ticket = await ask();
  assert.notEqual(ticket, first);
  await check(ops);
  await check(patient);
  if (process.env.V2_OWNED_REHEARSAL === process.env.POLARIS_V2_REHEARSAL)
    await ops.screenshot({
      path: "test-results/care-space-recovery.png",
      fullPage: true,
    });
  assert(await assigned.isVisible());
  await button(ops, "Retry guide").click();
  await assigned.waitFor({ state: "detached", timeout: 10000 });
  await helper.getByText("Free retries", { exact: true }).waitFor();
  await ops.getByText("Retry accepted").waitFor();
  await ops.getByText("No active requests").waitFor();
  await patient
    .getByText("Private rehearsal excerpt.", { exact: true })
    .waitFor({ timeout: 45000 });
  await patient.getByText("Free retry started by Operator").waitFor();
  await patient.getByText(/Simulated credits · 1/).waitFor();
  const pdf = await patient
    .getByText("Download PDF")
    .getAttribute("href", { timeout: 30000 });
  assert.equal((await patient.request.get(base + pdf)).status(), 200);
  assert.equal((await ops.request.get(base + pdf)).status(), 404);
  assert.equal((await helper.request.get(base + pdf)).status(), 404);
  await checkHelper();
  const circle = await patient.context().newPage();
  await circle.goto(base + "/cases/ari/circle");
  await circle.getByText("Remove Lin", { exact: true }).click();
  await helper.waitForURL("**/inbox");
  await circle.close();
  await helper.close();
  console.log(
    "Operator retry removed the open helper assignment and kept the result private",
  );
  const duplicate = await ops.request.post(recovery, {
    headers: await viewHeaders(ops),
    form: { ticket },
  });
  assert.equal(duplicate.status(), 200);
  const receipt = await duplicate.text();
  assert(receipt.includes("Retry accepted"));
  for (const hidden of [
    "Ari",
    "Private rehearsal excerpt",
    pdf,
    "ari@example.test",
  ])
    assert(!receipt.includes(hidden));
  await patient.reload();
  await patient.getByText("Free retry started by Operator").waitFor();
  assert.equal(await patient.getByText("Download PDF").count(), 1);
  await patient.getByText(/Simulated credits · 1/).waitFor();
  if (
    process.env.POLARIS_V2_REHEARSAL &&
    process.env.V2_OWNED_REHEARSAL === process.env.POLARIS_V2_REHEARSAL
  )
    await inspectWallet(patient, "release", "Private rehearsal excerpt");
  console.log(
    "Operator recovery isolation, cancellation, free retry and patient-only PDF passed",
  );
} finally {
  await browser.close();
}
