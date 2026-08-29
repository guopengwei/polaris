import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

describe("reduced motion guardrail", () => {
  it("pairs explicit animation utilities with a reduced-motion override", () => {
    const violations: string[] = [];
    for (const file of collectTsxFiles("app")) {
      const source = readFileSync(file, "utf8");
      for (const [index, line] of source.split("\n").entries()) {
        if (/\banimate-(?:spin|pulse|ping|ripple|in|out)\b/.test(line)) {
          if (!line.includes("motion-reduce:")) {
            violations.push(`${file}:${index + 1}`);
          }
        }
      }
    }
    expect(violations).toEqual([]);
  });
});

function collectTsxFiles(directory: string): string[] {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) return collectTsxFiles(path);
    return entry.isFile() && entry.name.endsWith(".tsx") ? [path] : [];
  });
}
