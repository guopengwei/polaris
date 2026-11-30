import { createHash } from "node:crypto";
import { expect, it } from "vitest";
import { guidelineResponseJsonSchema } from "~/lib/guideline/contract";

function canonicalJson(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(canonicalJson);
  if (!value || typeof value !== "object") return value;
  return Object.fromEntries(
    Object.keys(value)
      .sort()
      .map((key) => [key, canonicalJson(Reflect.get(value, key))]),
  );
}

// Digests of the two published worker schemas before the family migration.
// Keep required/enum ordering, numeric ranges, nullability and optional bindings.
it.each([
  [false, "4ff271fc022661ecf6f47bdc7083ddca9d809cbeccbe55379f50165cb07ef5de"],
  [true, "adfcc9785966f5ffd1d5375631ff3adae67e476973cd6e0885caf42d90ee2e8a"],
] as const)(
  "preserves the complete provider schema (enhanced=%s)",
  (enhanced, digest) => {
    const schema = guidelineResponseJsonSchema(enhanced);
    expect(schema.required?.includes("evidenceAssessment")).toBe(enhanced);
    expect(schema.properties?.complianceScore).toEqual({
      type: ["number", "null"],
      minimum: 0,
      maximum: 100,
    });
    expect(
      createHash("sha256")
        .update(JSON.stringify(canonicalJson(schema)))
        .digest("hex"),
    ).toBe(digest);
  },
);
