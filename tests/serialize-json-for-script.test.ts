import { describe, expect, it } from "vitest";

import { serializeJsonForScript } from "~/lib/security/script";

describe("serializeJsonForScript", () => {
  it("escapes HTML-sensitive characters", () => {
    const input = {
      payload: "</script><img src=x onerror=1>&",
    };

    const serialized = serializeJsonForScript(input);

    expect(serialized).not.toContain("</script>");
    expect(serialized).toContain("\\u003c");
    expect(serialized).toContain("\\u003e");
    expect(serialized).toContain("\\u0026");
    expect(JSON.parse(serialized)).toEqual(input);
  });

  it("escapes JavaScript line separator characters", () => {
    const input = {
      lineSeparator: "\u2028",
      paragraphSeparator: "\u2029",
    };

    const serialized = serializeJsonForScript(input);

    expect(serialized).toContain("\\u2028");
    expect(serialized).toContain("\\u2029");
    expect(serialized).not.toContain("\u2028");
    expect(serialized).not.toContain("\u2029");
    expect(JSON.parse(serialized)).toEqual(input);
  });

  it("preserves JSON semantics for nested values", () => {
    const input = {
      nested: { value: 123, list: ["ok", true, null] },
    };

    const serialized = serializeJsonForScript(input);

    expect(JSON.parse(serialized)).toEqual(input);
  });
});
