import { describe, expect, it } from "vitest";

import { parseGeminiJson } from "~/lib/gemini/parse-json";

describe("parseGeminiJson", () => {
  it("parses plain JSON", () => {
    expect(parseGeminiJson<{ foo: string }>('{"foo":"bar"}')).toEqual({
      foo: "bar",
    });
  });

  it("parses JSON inside code fences", () => {
    const payload = '```json\n{"value":42}\n```';
    expect(parseGeminiJson<{ value: number }>(payload)).toEqual({
      value: 42,
    });
  });

  it("parses nested response envelope", () => {
    const payload = '{"json":"{\\"answer\\":\\"ok\\"}"}';
    expect(parseGeminiJson<{ answer: string }>(payload)).toEqual({
      answer: "ok",
    });
  });

  it("returns null when content cannot be parsed", () => {
    expect(parseGeminiJson("nonsense")).toBeNull();
  });
});
