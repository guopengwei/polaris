import assert from "node:assert/strict";
import { check } from "./check-page.mjs";
import { fixtureOrigin } from "./local-state.mjs";

export async function doseDemo(profile, helper, capture) {
  const root = fixtureOrigin + "/cases/mei";
  const name = "Private fixture " + crypto.randomUUID().slice(0, 8);
  const when = "2026-11-01T01:15";
  const at = "2026-11-01T09:15:00.000Z";
  const rows = (p) => p.getByRole("article").filter({ hasText: name });
  const save = (p) => p.getByRole("button", { name: "Save entry" });
  const picker = (p) => p.getByLabel(/This time occurs twice/);
  const confirm = (p) => p.getByLabel(/Possible duplicate/);
  const time = (p) => p.getByLabel(/Local date and time/);
  const amount = (p) => p.getByLabel("Reported amount");
  const west = await profile("Mei", true, "America/Los_Angeles");
  await west.goto(root + "/plan");
  const report = async () => {
    await west
      .getByRole("combobox", { name: "Entry", exact: true })
      .selectOption("dose");
    await west.getByLabel("Medication name").fill(name);
    await amount(west).fill("1.50");
    await west.getByLabel("Unit", { exact: true }).fill("mL");
    await time(west).fill(when);
    assert(await save(west).isDisabled());
    await picker(west).selectOption(at);
  };
  await report();
  await time(west).fill("2026-03-08T02:30");
  await west.getByText(/This time does not exist/).waitFor();
  assert(await save(west).isDisabled());
  await time(west).fill(when);
  await picker(west).selectOption(at);
  await save(west).click();
  await rows(west)
    .getByText(/Scheduled/)
    .waitFor();
  await report();
  await confirm(west).check();
  for (const edit of [
    () => amount(west).fill("1.25"),
    () => west.getByLabel("Unit", { exact: true }).fill("ml"),
    () => west.getByLabel("As needed", { exact: true }).check(),
  ]) {
    await edit();
    assert(!(await confirm(west).isChecked()));
    await confirm(west).check();
  }
  await check(west);
  await capture(west, "dose");
  const attempts = [];
  await west.route(
    "**/api/cases/mei/actions",
    async (route) => {
      attempts.push(route.request().postData());
      if (attempts.length === 1) {
        assert((await route.fetch()).ok());
        await route.abort();
      } else await route.continue();
    },
    { times: 2 },
  );
  await save(west).click();
  await west.getByText("Saved privately", { exact: true }).waitFor();
  assert.equal(attempts.length, 2);
  assert.equal(attempts[1], attempts[0]);
  await rows(west).filter({ hasText: "1.25 ml" }).waitFor();
  const east = await profile("Mei", true, "Asia/Taipei");
  await east.goto(root + "/plan");
  await rows(east)
    .filter({ hasText: "1.25 ml" })
    .getByRole("button", { name: "Correct" })
    .click();
  assert.equal(await time(east).inputValue(), when);
  assert.equal(await picker(east).inputValue(), at);
  await amount(east).fill("1.00");
  await confirm(east).check();
  await save(east).click();
  await rows(east)
    .filter({ hasText: "1.25 ml" })
    .getByText("Replaced")
    .waitFor();
  assert.equal(await rows(east).count(), 3);
  await east.goto(root);
  const link = east.getByRole("link", { name: "Last reported dose" });
  const panel = east.locator("section").filter({ has: link });
  await panel
    .getByText(/1.00 ml/)
    .first()
    .waitFor();
  assert((await panel.innerText()).includes("America/Los_Angeles"));
  assert.equal(
    await panel.locator("time").first().getAttribute("datetime"),
    at,
  );
  await link.click();
  await east.locator("article:target").filter({ hasText: "1.00 ml" }).waitFor();
  for (const path of ["", "/plan.data"]) {
    const response = await helper.request.get(root + path);
    assert.equal(response.status(), 200);
    assert(!(await response.text()).includes(name));
  }
  await west.context().close();
  await east.context().close();
  console.log(
    "Private dose review, clock changes, travel correction and Today history passed",
  );
}
