import assert from "node:assert/strict";
import { check } from "./check-page.mjs";
import { fixtureOrigin as base } from "./local-state.mjs";

const button = (page, name) => page.getByRole("button", { name, exact: true });
const other = "Second case review";
const open = (page, patient) =>
  page.getByRole("link", { name: new RegExp(patient + " · Open check-in") });

export async function assignSecondCase(ari, nora) {
  await ari.goto(base + "/cases/ari/circle");
  await ari.getByLabel("Invite someone").selectOption("nora@example.test");
  await ari.getByRole("combobox", { name: /Access/ }).selectOption("nurse");
  await button(ari, "Invite").click();
  await ari.getByText("Invitation saved in their inbox").waitFor();
  await nora.goto(base + "/inbox");
  await nora.getByText(/Accept · Nurse drill/).click();
  await nora.waitForURL("**/cases/ari");
  await ari.goto(base + "/cases/ari");
  await ari.getByLabel("Symptom log").fill(other);
  await ari
    .getByLabel("Visible to")
    .selectOption({ label: "Nora · Nurse drill" });
  await button(ari, "Share for drill").click();
  await ari
    .getByRole("article")
    .filter({ hasText: other })
    .getByText(/Assigned to Nora/)
    .waitFor();
}

export async function openFollowUp(nora, patient, note, absent) {
  await open(nora, patient).focus();
  await nora.keyboard.press("Enter");
  await nora.waitForURL(
    new RegExp("/cases/" + patient.toLowerCase() + "#follow-up-"),
  );
  const card = nora.locator("article:target").filter({ hasText: note });
  await card.waitFor();
  assert(await card.evaluate((el) => el === document.activeElement));
  await card.getByRole("heading", { name: patient, exact: true }).waitFor();
  assert(!(await nora.content()).includes(absent));
}

export async function verifyTwoCases(nora, capture) {
  await open(nora, "Ari").waitFor();
  const cards = nora.locator("#team article");
  assert.equal(await cards.count(), 2);
  await cards
    .first()
    .getByText(/Urgent · Awaiting acknowledgment/)
    .waitFor();
  await cards.first().getByText("Synthetic review").waitFor();
  await nora.setViewportSize({ width: 375, height: 900 });
  await capture(nora, "nurse-inbox");
  await nora.evaluate(() => {
    document.documentElement.style.fontSize = "200%";
  });
  await check(nora);
}

export async function finishSecondCase(ari, nora, kai) {
  assert(!(await kai.content()).includes(other));
  await nora.goto(base + "/inbox");
  assert.equal(await open(nora, "Mei").count(), 0);
  await openFollowUp(nora, "Ari", other, "Synthetic review");
  await button(nora, "Acknowledge").click();
  await nora.getByLabel(/Reviewed reply to Ari/).fill("Ari reviewed");
  await button(nora, "Share reply and resolve").click();
  await ari.getByText("Ari reviewed").waitFor();
  await ari.goto(base + "/cases/ari/circle");
  await button(ari, "Remove Nora").click();
  await button(ari, "Remove Nora").waitFor({ state: "detached" });
  console.log(
    "Two assigned nurse cases, urgency order and keyboard destinations passed",
  );
}

export async function sendReviewedHandoff(nora) {
  const route = base + "/api/cases/mei/actions";
  const attempts = [];
  async function loseFirst(request) {
    attempts.push(request.request().postDataJSON());
    if (attempts.length > 1) return request.continue();
    const response = await request.fetch();
    assert.equal(response.status(), 200);
    await request.abort();
  }
  await nora.route(route, loseFirst);
  try {
    await Promise.all([
      nora.waitForResponse(
        (response) => response.url() === route && response.status() === 200,
      ),
      button(nora, "Send handoff").click(),
    ]);
  } finally {
    await nora.unroute(route, loseFirst);
  }
  assert.equal(attempts.length, 2);
  assert.equal(attempts[0].input.kind, "handoff");
  assert.deepEqual(attempts[0], attempts[1]);
}
