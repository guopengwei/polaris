import assert from "node:assert/strict";
import { fixtureOrigin as base } from "./local-state.mjs";

export async function viewHeaders(page) {
  const tag = await page
    .locator('meta[name="care-view"]')
    .getAttribute("content");
  assert.match(tag, /^[0-9a-f]{64}$/);
  return { Origin: base, "X-Care-View": tag };
}

// Disposable synthetic state only. Keep browser storage snapshots in memory.
export async function sessionDemo(browser, profile) {
  const old = await profile("Mei", true);
  const other = await profile("Mei", true);
  const oldHeaders = await viewHeaders(old);
  const context = old.context();
  const prior = await browser.newContext({
    storageState: await context.storageState(),
  });
  const settings = await context.newPage();
  await settings.goto(base + "/settings");
  // Observe the server close independently of the tab's navigation,
  // which can itself terminate the browser connection.
  const observer = await prior.newPage();
  await observer.goto(base);
  await observer.evaluate(
    () =>
      new Promise((resolve, reject) => {
        const ws = new WebSocket("/api/cases/mei/ws");
        ws.onopen = () => resolve();
        ws.onerror = () => reject(new Error("Room failed to open"));
        ws.onclose = (event) => {
          window.roomClose = event.code;
        };
      }),
  );
  await old.getByLabel("Symptom log").fill("Private unsaved fixture");
  const switcher = await context.newPage();
  await switcher.goto(base);
  await switcher.getByText("Ari", { exact: true }).click();
  await switcher.waitForURL("**/cases/ari");
  const nextHeaders = await viewHeaders(switcher);
  assert.notEqual(oldHeaders["X-Care-View"], nextHeaders["X-Care-View"]);
  await observer.waitForFunction(() => window.roomClose, undefined, {
    timeout: 12000,
  });
  assert.equal(await observer.evaluate(() => window.roomClose), 4001);
  await old.waitForURL("**/?session=changed", { timeout: 10000 });
  await settings.waitForURL("**/?session=changed", { timeout: 10000 });
  await old.getByRole("alert").filter({ hasText: "session changed" }).waitFor();
  assert(!(await old.content()).includes("Private unsaved fixture"));
  assert.equal((await prior.request.get(base + "/cases/mei")).status(), 401);
  assert.equal((await other.request.get(base + "/cases/mei")).status(), 200);
  for (const headers of [oldHeaders, { Origin: base }]) {
    const response = await switcher.request.post(
      base + "/api/cases/ari/actions",
      {
        headers,
        data: {
          key: crypto.randomUUID(),
          input: { kind: "goal", text: "Stale fixture draft" },
        },
      },
    );
    assert.equal(response.status(), 412);
    const form = await switcher.request.post(base + "/settings/delivery", {
      headers: { Origin: base },
      form: { enabled: "yes", careView: headers["X-Care-View"] ?? "" },
      maxRedirects: 0,
    });
    assert.equal(form.status(), 412);
  }
  await switcher.reload();
  assert(!(await switcher.content()).includes("Stale fixture draft"));
  await switcher.goto(base + "/settings");
  await switcher
    .getByRole("button", { name: "Allow simulated alerts" })
    .waitFor();
  const beforeExit = await browser.newContext({
    storageState: await context.storageState(),
  });
  const second = await context.newPage();
  await second.goto(base + "/cases/ari");
  await switcher.getByRole("button", { name: "Sign out" }).click();
  await switcher.waitForURL("**/?session=changed", { timeout: 10000 });
  await second.waitForURL("**/?session=changed", { timeout: 10000 });
  assert(
    !(await context.cookies()).some((c) =>
      c.name.startsWith("polaris-care-v2."),
    ),
  );
  for (const client of [beforeExit, context])
    assert.equal(
      (await client.request.get(base + "/cases/ari.data")).status(),
      401,
    );
  for (const client of [beforeExit, prior, context, other.context()])
    await client.close();
  console.log(
    "Session replacement, stale forms, private tabs, room closure and separate browser sign-out passed",
  );
}
