// @vitest-environment node
import { expect, it } from "vitest";
import { stagingStatus } from "../scripts/release/staging-maintenance.mjs";

it("reports anonymous work by producer without exposing object names or claiming a full drain", () => {
  const prefix = "system/staging-maintenance/v1/";
  const reading = stagingStatus({
    success: true,
    result: [
      { key: `${prefix}closed` },
      { key: `${prefix}active/app/fetch/11111111-1111-4111-8111-111111111111` },
      {
        key: `${prefix}active/doc/workflow/22222222-2222-4222-8222-222222222222`,
      },
    ],
  });
  expect(reading).toEqual({
    held: true,
    tracked: 2,
    byHandler: { "app/fetch": 1, "doc/workflow": 1 },
  });
  expect(() =>
    stagingStatus({
      success: true,
      result: [],
      result_info: { cursor: "more" },
    }),
  ).toThrow();
  expect(() =>
    stagingStatus({ success: true, result: [{ key: "other" }] }),
  ).toThrow();
});

it("only reopens the same staging hold and leaves active records alone", async () => {
  const { setHold } = await import(
    "../scripts/release/staging-maintenance.mjs"
  );
  const a = "11111111-1111-4111-8111-111111111111";
  const b = "22222222-2222-4222-8222-222222222222";
  let value = "";
  const store = {
    status: async () => ({
      held: !!value,
      tracked: 1,
      byHandler: { "app/fetch": 1 },
    }),
    read: () => value,
    close: (id: string) => {
      value = id;
    },
    open: () => {
      value = "";
    },
  };
  expect(await setHold("hold", a, store)).toMatchObject({
    held: true,
    tracked: 1,
  });
  await expect(setHold("hold", b, store)).rejects.toThrow();
  await expect(setHold("resume", b, store)).rejects.toThrow();
  await expect(setHold("production", a, store)).rejects.toThrow();
  expect(value).toBe(a);
  expect(await setHold("resume", a, store)).toMatchObject({
    held: false,
    tracked: 1,
  });
});
