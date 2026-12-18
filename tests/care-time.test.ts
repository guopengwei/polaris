import { expect, it } from "vitest";
import { localInput, possibleInstants } from "~/lib/v2/local-time";

it("rejects missing local minutes and distinguishes both occurrences of a repeated minute", () => {
  const zone = "America/Los_Angeles";
  expect(possibleInstants("2026-03-08T02:30", zone)).toEqual([]);
  expect(possibleInstants("2026-11-01T01:15", zone)).toEqual([
    "2026-11-01T08:15:00.000Z",
    "2026-11-01T09:15:00.000Z",
  ]);
  expect(possibleInstants("2026-02-29T02:30", zone)).toEqual([]);
  expect(possibleInstants("", zone)).toEqual([]);
});

it("keeps the original time, offset and precision across a quantity-only correction", () => {
  const at = "2026-11-01T01:15:24.256-08:00";
  const zone = "America/Los_Angeles";
  expect(localInput(at, zone)).toBe("2026-11-01T01:15");
  expect(possibleInstants("2026-11-01T01:15", zone, at)).toEqual([
    "2026-11-01T08:15:00.000Z",
    at,
  ]);
  expect(possibleInstants("2026-11-01T03:15", zone, at)).toEqual([
    "2026-11-01T11:15:00.000Z",
  ]);
});

it("supports fractional offsets, half-hour transitions and midnight", () => {
  expect(possibleInstants("2026-12-17T00:00", "Asia/Kathmandu")).toEqual([
    "2026-12-16T18:15:00.000Z",
  ]);
  expect(possibleInstants("2026-04-05T01:40", "Australia/Lord_Howe")).toEqual([
    "2026-04-04T14:40:00.000Z",
    "2026-04-04T15:10:00.000Z",
  ]);
});
