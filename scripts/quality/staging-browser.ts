import { basename } from "node:path";
import type { FullConfig, Reporter, Suite } from "@playwright/test/reporter";
import { z } from "zod/v3";

const widths = [375, 768, 1024, 1440];
const cases = ["patient", "supported", "managed", "arabic", "expiry"];
const staging = "https://polaris-app-staging.dpathsg.workers.dev";
const scenario = z.object({
  password: z.string().min(1),
  emails: z.record(z.string().email()),
  ids: z.record(z.string().regex(/^[\w-]+$/u)),
  conditionIds: z.record(z.string().regex(/^[\w-]+$/u)),
  docs: z.record(z.string().regex(/^[\w-]+$/u)),
});

export function requireAttentionScenarios(
  value: string | undefined,
  revision: string | undefined,
  url: string | undefined,
) {
  const fail = () =>
    new Error(
      "Expected isolated synthetic staging attention fixtures for this revision",
    );
  if (
    !value ||
    !revision ||
    !/^[a-f0-9]{40}$/u.test(revision) ||
    url?.replace(/\/$/u, "") !== staging
  )
    throw fail();
  let raw: unknown;
  try {
    raw = JSON.parse(value);
  } catch {
    throw fail();
  }
  const parsed = z
    .object({
      synthetic: z.literal(true),
      revision: z.literal(revision),
      scenarios: z.record(scenario),
    })
    .safeParse(raw);
  if (!parsed.success) throw fail();
  const { scenarios } = parsed.data;
  const used = new Set<string>();
  const distinct = (id: string | undefined) => {
    if (!id || used.has(id)) throw fail();
    used.add(id);
  };
  for (const width of widths)
    for (const name of cases) {
      const key = `${name}-${width}`;
      const item = scenarios[key];
      const patient = name === "managed" ? "proxy" : "patient";
      const persona =
        name === "supported" || name === "managed" ? "caregiver" : "patient";
      if (
        !item?.emails[persona] ||
        (name === "expiry" &&
          (!item.emails.viewer || item.emails.viewer === item.emails.patient))
      )
        throw fail();
      distinct(item.ids[patient]);
      distinct(item.conditionIds[patient]);
      if (name !== "expiry" && name !== "arabic") distinct(item.docs[key]);
    }
  return scenarios;
}

const expected = new Map([
  ["accessibility.spec.ts", 9],
  ["authenticated-journeys.spec.ts", 3],
  ["patient-attention.spec.ts", 5],
]);
type Result = { project: string; file: string; title: string; passed: boolean };
export function completeBrowserMatrix(results: Result[]) {
  return (
    results.length ===
      widths.length * [...expected.values()].reduce((a, b) => a + b) &&
    results.every((result) => result.passed) &&
    new Set(
      results.map(({ project, file, title }) =>
        JSON.stringify([project, file, title]),
      ),
    ).size === results.length &&
    widths.every((width) =>
      [...expected].every(
        ([file, count]) =>
          results.filter(
            (result) =>
              result.project === `chromium-${width}` && result.file === file,
          ).length === count,
      ),
    )
  );
}

export default class StagingBrowserReporter implements Reporter {
  private root?: Suite;
  onBegin(_config: FullConfig, suite: Suite) {
    this.root = suite;
  }
  async onEnd() {
    const results =
      this.root?.allTests().map((test) => ({
        project: test.parent.project()?.name ?? "",
        file: basename(test.location.file),
        title: test.title,
        passed:
          test.results.length === 1 && test.results[0]?.status === "passed",
      })) ?? [];
    if (!completeBrowserMatrix(results)) {
      console.error(
        "Expected every staging scenario to pass once at all four widths",
      );
      return { status: "failed" as const };
    }
  }
}
