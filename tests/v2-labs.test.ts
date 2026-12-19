// @vitest-environment node
import { expect, it } from "vitest";
import { labSeries } from "~/lib/v2/lab-series";
import {
  createManualLab,
  deleteManualLab,
  readCaseLabs,
} from "~/lib/v2/labs.server";
import { fixture } from "./mocks/care-space";

it("retains zero and same-day conflicts, separates exact units and replays without a snapshot", async () => {
  const { db, mei } = await fixture();
  const ctx = { db, actor: mei, caseId: "mei" };
  const row = {
    key: "a",
    name: "Hb",
    kind: "numeric",
    token: "0.00",
    low: 1,
    high: 6,
    unit: "g/dL",
    date: "2024-02-29",
  };
  const add = (fields = {}) => createManualLab(ctx, { ...row, ...fields });
  const first = await add();
  expect(await add()).toEqual(first);
  await expect(add({ token: "1" })).rejects.toMatchObject({ status: 409 });
  for (const bad of [
    { date: "2025-02-29" },
    { unit: "" },
    { low: 7 },
    { kind: "qualitative" },
    { token: "NaN" },
  ])
    await expect(add(bad)).rejects.toMatchObject({ status: 400 });
  await add({ key: "b", date: "2024-01-01" });
  const conflict = await add({ key: "c", token: "3" });
  await add({ key: "d", unit: "G/dL" });
  const rows = await readCaseLabs(ctx);
  expect(rows).toHaveLength(4);
  expect(labSeries(rows)).toHaveLength(2);
  expect(labSeries(rows).find((s) => s.conflict)).toMatchObject({
    points: [],
    section: 0,
  });
  await deleteManualLab(ctx, conflict.id);
  await deleteManualLab(ctx, conflict.id);
  expect(
    labSeries(await readCaseLabs(ctx))[0]?.points.map((p) => p.value),
  ).toEqual([0, 0]);
});
