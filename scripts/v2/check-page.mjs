import assert from "node:assert/strict";
import AxeBuilder from "@axe-core/playwright";

// An injected html rule loses to the app's :root font shorthand.
// Check the computed size on the actual page before scanning for overflow.
export async function checkDoubleText(page) {
  const ratio = await page.evaluate(() => {
    const root = document.documentElement;
    const size = () => Number.parseFloat(getComputedStyle(root).fontSize);
    const before = size();
    root.style.fontSize = "200%";
    return size() / before;
  });
  assert.equal(ratio, 2);
  await check(page);
}

export async function check(page) {
  const result = await new AxeBuilder({ page }).analyze();
  assert.deepEqual(
    result.violations
      .filter((v) => ["critical", "serious"].includes(v.impact))
      .map((v) => [v.id, v.nodes[0].target]),
    [],
  );
  assert(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    ),
  );
}
