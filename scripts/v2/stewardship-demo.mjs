import assert from "node:assert/strict";
import { chromium } from "@playwright/test";
import { checkComfort } from "./comfort-demo.mjs";
import { fixtureOrigin, localState } from "./local-state.mjs";

// Invoked only by smoke.mjs after it starts its own isolated fixture.
// Archive invalidates grants, so never run this step against the normal demo.
if (
  localState() === ".wrangler/v2-state" ||
  process.env.V2_OWNED_REHEARSAL !== process.env.POLARIS_V2_REHEARSAL
)
  throw new Error("A disposable smoke fixture is required");
const base = fixtureOrigin;
const home = base + "/cases/mei";
const browser = await chromium.launch({
  executablePath: process.env.BROWSER_BIN,
});
const button = (p, name) => p.getByRole("button", { name, exact: true });
async function login(name) {
  const p = await browser.newPage();
  p.setDefaultTimeout(15000);
  await p.goto(base);
  await p.getByText(name, { exact: true }).click();
  await p.waitForSelector("main h1");
  return p;
}
try {
  const mei = await login("Mei");
  const registrar = await login("Registrar");
  const lin = await login("Lin");
  const kai = await login("Kai");
  const reader = await login("Sam");
  await mei.goto(home + "/plan");
  const recall = "Remember the garden " + crypto.randomUUID().slice(0, 6);
  await mei
    .getByRole("combobox", { name: "Entry", exact: true })
    .selectOption("keepsake");
  await mei.getByRole("textbox").first().fill(recall);
  await mei.getByLabel(/Keep this text/).check();
  await button(mei, "Save entry").click();
  await mei.getByText(recall, { exact: true }).waitFor();
  await button(mei, "Turn on").click();
  await button(mei, "Turn off").waitFor();
  await checkComfort(browser, mei);
  await mei.goto(home + "/circle");
  for (const [p, name] of [
    [lin, "Lin"],
    [kai, "Kai"],
    [reader, "Sam"],
  ]) {
    await mei
      .getByLabel("Invite someone")
      .selectOption(name.toLowerCase() + "@example.test");
    await mei.getByRole("combobox", { name: "Access" }).selectOption("view");
    await button(mei, "Invite").click();
    await mei.getByText("Invitation saved in their inbox").waitFor();
    await p.reload();
    await p.getByText("Accept · View").click();
    await p.waitForURL(home);
    await button(mei, "Remove " + name).waitFor();
    assert(!(await p.content()).includes(recall));
    assert.equal(await p.getByText(/Acting for/).count(), 0);
  }
  await mei.goto(home + "/plan");
  const memory = mei.getByRole("article").filter({ hasText: recall });
  await memory.getByText("Choose who can read this keepsake").click();
  await lin.goto(home + "/plan");
  await reader.goto(home + "/plan");
  await button(memory, "Share this keepsake with Lin").click();
  await lin.getByText(recall, { exact: true }).waitFor();
  await reader.reload();
  assert(!(await reader.content()).includes(recall));
  const attempts = [];
  await mei.route(
    "**/api/cases/mei/actions",
    async (route) => {
      attempts.push(route.request().postDataJSON());
      if (attempts.length === 1) {
        assert((await route.fetch()).ok());
        await route.abort();
      } else await route.continue();
    },
    { times: 2 },
  );
  await button(memory, "Stop sharing with Lin").click();
  await button(memory, "Share this keepsake with Lin").waitFor();
  assert.equal(attempts.length, 2);
  assert.equal(attempts[0].input.kind, "stopMemory");
  assert.deepEqual(attempts[0], attempts[1]);
  await lin.getByText(recall, { exact: true }).waitFor({ state: "detached" });
  await mei.goto(home + "/circle");
  console.log("Grant-bound keepsake sharing and withdrawal passed");
  assert.equal(
    await mei
      .getByLabel("Nominate a steward")
      .getByRole("option", { name: "Sam" })
      .count(),
    0,
  );
  for (const [p, name] of [
    [lin, "Lin"],
    [kai, "Kai"],
  ]) {
    await mei.getByLabel("Nominate a steward").selectOption({ label: name });
    await mei.getByLabel(/I authorize this person/).check();
    await button(
      mei,
      name === "Lin" ? "Request review" : "Request transfer",
    ).click();
    await mei.getByText(name + " · Awaiting registrar").waitFor();
    await registrar.reload();
    await registrar.getByText("Mei · " + name).waitFor();
    assert(!(await registrar.content()).includes(recall));
    assert.equal((await registrar.request.get(home)).status(), 404);
    if (name === "Kai") await lin.getByText("Acting for Mei").waitFor();
    await registrar.getByLabel(/I checked both names/).check();
    await button(registrar, "Verify for one hour").click();
    await mei.getByText(name + " · Active").waitFor();
    await p.waitForURL("**/inbox");
    await p.reload();
    await p.getByRole("link", { name: "Mei · Visit steward" }).click();
    await p.getByText("Acting for Mei").waitFor();
    if (name === "Lin") {
      await p.getByLabel("Local date and time").fill("2027-04-05T14:00");
      await p.getByLabel("I checked this time for Mei").check();
      await button(p, "Save visit time").click();
      await p.getByText("Visit time recorded").waitFor();
    } else {
      await lin.waitForURL("**/inbox");
      await lin.goto(home);
      assert.equal(await lin.getByText("Acting for Mei").count(), 0);
    }
  }
  await mei.goto(home + "/plan");
  await mei
    .getByText(/Lin · Saved/)
    .first()
    .waitFor();
  await mei.getByLabel(/I confirm this change/).check();
  await button(mei, "Archive case").click();
  await mei.getByText("Remembering", { exact: true }).waitFor();
  await mei.getByText(recall, { exact: true }).waitFor();
  for (const p of [lin, kai, reader]) {
    await p.waitForURL("**/inbox");
    assert.equal((await p.request.get(home + "/plan")).status(), 404);
    assert(!(await p.content()).includes(recall));
  }
  await mei.getByLabel(/I confirm this change/).check();
  await button(mei, "Reverse archive").click();
  await button(mei, "Archive case").waitFor();
  for (const p of [lin, kai, reader])
    assert.equal((await p.request.get(home)).status(), 404);
  await button(mei, "Turn off").click();
  await button(mei, "Turn on").waitFor();
  console.log(
    "Steward transfer, Comfort Mode, private archive and reversal passed",
  );
} finally {
  await browser.close();
}
