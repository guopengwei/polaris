import {
  normaliseEnum,
  normaliseEnumInput,
  normaliseStringArray,
} from "@workers/shared/normalise";
import { describe, expect, it } from "vitest";

describe("worker normalisers", () => {
  it("normalises strings and drops empty values from arrays", () => {
    expect(
      normaliseStringArray([
        " keep ",
        "",
        null,
        123,
        { toString: () => " ok " },
      ]),
    ).toEqual(["keep", "123", "ok"]);
    expect(normaliseStringArray("not-array")).toEqual([]);
  });

  it("normalises enum input into lower snake case", () => {
    expect(normaliseEnumInput(" High Priority ")).toBe("high_priority");
    expect(normaliseEnumInput("needs-verification")).toBe("needs_verification");
    expect(normaliseEnumInput(null)).toBe("");
  });

  it("maps enum values, aliases, contains rules, and fallbacks", () => {
    type Priority = "critical" | "important" | "helpful";
    const priorityRules = [
      { value: "critical", aliases: ["urgent", "asap"], includes: ["crit"] },
      { value: "important", aliases: ["high", "medium"], includes: ["import"] },
      { value: "helpful", aliases: ["low"], includes: ["help"] },
    ] as const;

    expect(normaliseEnum<Priority>("URGENT", priorityRules, "helpful")).toBe(
      "critical",
    );
    expect(normaliseEnum<Priority>("high", priorityRules, "helpful")).toBe(
      "important",
    );
    expect(
      normaliseEnum<Priority>("this is helpful", priorityRules, "critical"),
    ).toBe("helpful");
    expect(normaliseEnum<Priority>("unknown", priorityRules, "helpful")).toBe(
      "helpful",
    );
    expect(normaliseEnum<Priority>("unknown", priorityRules)).toBeUndefined();
  });
});
