// @vitest-environment node
import { expect, it } from "vitest";
import { mutate, readCase } from "~/lib/v2/care.server";
import { csv, filterTimeline } from "~/lib/v2/timeline";
import {
  createManualTimelineEvent,
  deleteManualTimelineEvent,
  readCaseTimeline,
} from "~/lib/v2/timeline.server";
import { insightCase } from "./mocks/insight-case";

it("uses current visits in their original zone, protects CSV cells and clamps month ends", async () => {
  const { ctx, db, mei } = await insightCase();
  const visit = {
    kind: "visit",
    text: "clinic",
    zone: "America/New_York",
    at: "2026-03-08T06:00:00Z",
  } as const;
  const old = await mutate(db, mei, "mei", "first", visit);
  await mutate(db, mei, "mei", "second", {
    ...visit,
    at: "2026-03-09T03:30:00Z",
    replaces: old.id,
  });
  const { id } = await createManualTimelineEvent(ctx, {
    key: "new",
    date: "2025-12-31",
    title: "=1+1",
    type: "milestone",
  });
  const rows = await readCaseTimeline(
    ctx,
    (await readCase(db, mei, "mei")).plan,
    0,
  );
  expect(rows.map((r) => r.date)).toEqual([
    "2026-03-08",
    "2026-01-04",
    "2025-12-31",
  ]);
  expect(filterTimeline(rows, "", "", 3, "2026-03-31")).toHaveLength(3);
  expect(filterTimeline(rows, "", "", 3, "2026-04-30")).toHaveLength(1);
  expect(csv([["a,b", "  =1", 'a\n"']])).toBe('"a,b","\'  =1","a\n"""');
  await deleteManualTimelineEvent(ctx, id);
  expect(await readCaseTimeline(ctx, [], 0)).toHaveLength(1);
});
