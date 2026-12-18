import assert from "node:assert/strict";
import { check } from "./check-page.mjs";
import { fixtureOrigin as base } from "./local-state.mjs";

export async function verifyCredentialRenewal(reviewer, applicant, capture) {
  const form = reviewer.locator('form[action="/admin/credential"]');
  const initial = await form.evaluate((element) =>
    Object.fromEntries(new FormData(element)),
  );
  assert(
    initial.application && !initial.previous && initial.subject === "nora",
  );
  const dispatch = (review, key) =>
    reviewer.request.post(base + "/admin/credential", {
      headers: { Origin: base },
      form: { ...initial, review, key },
      maxRedirects: 0,
    });
  await reviewer.setViewportSize({ width: 375, height: 900 });
  await check(reviewer);
  await capture(reviewer, "credentials");
  await reviewer.getByRole("button", { name: "Decline application" }).click();
  await reviewer
    .getByText("No pending applications or active approvals.")
    .waitFor();
  await applicant.reload();
  await applicant
    .getByRole("button", { name: "Apply for staff drill" })
    .click();
  await applicant.getByText("Application pending review").waitFor();
  const retry = await dispatch("revoke", initial.key);
  assert.equal(retry.status(), 303);
  assert.equal(retry.headers().location, base + "/inbox");
  for (const key of [initial.key, crypto.randomUUID()]) {
    const stale = await dispatch("approve", key);
    assert.equal(stale.status(), 303);
    assert.equal(stale.headers().location, base + "/inbox?credential=stale");
  }
  await reviewer.goto(base + "/inbox?credential=stale");
  await reviewer
    .getByRole("alert")
    .filter({ hasText: "application changed" })
    .waitFor();
  await reviewer.getByLabel("Applicant").selectOption("nora");
  const current = await form.locator('input[name="application"]').inputValue();
  assert(current && current !== initial.application);
  await applicant.reload();
  await applicant.getByText("Application pending review").waitFor();
  await reviewer.setViewportSize({ width: 1024, height: 900 });
  console.log(
    "Scoped credential application, decline, replay and stale approval rejection passed",
  );
}

export async function applyForDrill(applicant) {
  const submit = applicant.getByRole("button", {
    name: /^Apply for (staff drill|renewal)$/,
  });
  if (await submit.count()) await submit.click();
  await applicant.getByText("Application pending review").waitFor();
}

export async function verifyActiveGrant(reviewer, sam, mei, capture) {
  const action = async (name) => {
    await reviewer.reload();
    await reviewer.getByLabel("Applicant").selectOption("sam");
    await reviewer.getByRole("button", { name, exact: true }).click();
    await reviewer.waitForURL("**/inbox");
  };
  const openRoom = async () => {
    await sam.goto(base + "/cases/mei");
    await sam.waitForFunction(() => window.testSocket?.readyState === 1);
    await sam.evaluate(() => {
      sessionStorage.removeItem("staffClose");
      window.testSocket.addEventListener("close", (event) =>
        sessionStorage.setItem("staffClose", String(event.code)),
      );
    });
  };
  const closed = async (status) => {
    await sam.waitForURL("**/inbox");
    assert.equal(
      await sam.evaluate(() => sessionStorage.getItem("staffClose")),
      "4003",
    );
    assert.equal(
      (await sam.request.get(base + "/api/cases/mei/access")).status(),
      status,
    );
  };
  await sam.getByText(/Approved until/).waitFor();
  await check(sam);
  await capture(sam, "standing");
  const second = await sam.context().newPage();
  try {
    await openRoom();
    await second.goto(base + "/inbox");
    await second.getByRole("button", { name: "Apply for renewal" }).click();
    await second.getByText("Application pending review").waitFor();
    await second.getByText(/Approved until/).waitFor();
    await action("Approve for one hour");
    await closed(204);
    const remove = mei.getByRole("button", { name: "Remove Sam" });
    await remove.waitFor();
    await openRoom();
    await action("Withdraw approval");
    await closed(404);
    await remove.waitFor({ state: "detached" });
    await sam.getByText(/Approval withdrawn/).waitFor();
    await applyForDrill(sam);
    await action("Approve for one hour");
    await sam.reload();
    await sam.getByText(/Approved until/).waitFor();
    assert.equal(
      (await sam.request.get(base + "/api/cases/mei/access")).status(),
      404,
    );
    await action("Withdraw approval");
  } finally {
    await second.close();
  }
  console.log(
    "Credential renewal and withdrawal closed both live rooms, refreshed the patient and prevented grant revival",
  );
}

// Only on the empty rehearsal. Accept before applying for the drill and
// discard the first response, then retry that same form from the inbox.
export async function verifyPendingMembership(mei, nora, capture) {
  const invite = mei.getByRole("button", { name: "Invite", exact: true });
  await mei.getByLabel("Invite someone").selectOption("nora@example.test");
  await mei.getByRole("combobox", { name: "Access" }).selectOption("nurse");
  await invite.click();
  await mei.getByText("Invitation saved in their inbox").waitFor();
  await nora.goto(base + "/inbox");
  const form = nora.locator('form[action="/api/invitations/reply"]');
  const body = await form.evaluate((element) =>
    Object.fromEntries(new FormData(element)),
  );
  const accept = () =>
    nora.request.post(base + "/api/invitations/reply", {
      headers: { Origin: base },
      form: { ...body, decision: "accept" },
      maxRedirects: 0,
    });
  const first = await accept();
  assert.equal(first.status(), 303);
  assert.equal(first.headers().location, base + "/inbox?reply=pending");
  await form.getByRole("button", { name: /Accept · Nurse drill/ }).click();
  await nora.waitForURL(base + "/inbox?reply=pending");
  await nora.getByText(/Access is unavailable/).waitFor();
  assert(!(await nora.content()).includes("Mei"));
  assert.equal((await nora.request.get(base + "/cases/mei")).status(), 404);
  const remove = mei.getByRole("button", { name: "Remove Nora" });
  await mei.getByText(/This role is inactive/).waitFor();
  assert.equal(
    await mei.getByRole("button", { name: /Change to View · Nora/ }).count(),
    0,
  );
  await mei.getByRole("combobox", { name: "Access" }).selectOption("view");
  await invite.click();
  await mei
    .getByRole("alert")
    .filter({ hasText: "Invitation not sent." })
    .waitFor();
  await check(mei);
  await capture(mei, "inactive-membership");
  await remove.click();
  await remove.waitFor({ state: "detached" });
  assert.equal(
    (await accept()).headers().location,
    base + "/inbox?reply=unavailable",
  );
  await nora.goto(base + "/inbox");
  assert.equal(await form.count(), 0);
  console.log(
    "Unapproved staff acceptance, lost reply, duplicate invitation and removal passed",
  );
}
