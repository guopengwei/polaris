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

  it("keeps legitimate curly quotes inside values", () => {
    const payload =
      '```json\n{"note":"The study concluded “stay the course.”"}\n```';
    expect(parseGeminiJson<{ note: string }>(payload)).toEqual({
      note: "The study concluded “stay the course.”",
    });
  });

  it("still normalises structural curly quotes when needed", () => {
    const payload = "```json\n{“value”: “ready”}\n```";
    expect(parseGeminiJson<{ value: string }>(payload)).toEqual({
      value: "ready",
    });
  });

  it("returns null when content cannot be parsed", () => {
    expect(parseGeminiJson("nonsense")).toBeNull();
  });
});
