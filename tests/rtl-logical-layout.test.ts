import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const SURFACE_DIRECTORIES = [
  "app/components/messaging",
  "app/components/reports",
  "app/components/settings",
  "app/routes/dashboard",
  "app/routes/settings",
] as const;

const PHYSICAL_UTILITY =
  /(?:^|\s)(?:(?:m[lr]|p[lr]|left|right|border-[lr]|text-(?:left|right))-[^\s"'`]+|rounded-(?:[bt][lr]|[lr])-[^\s"'`]+)/gm;

describe("RTL logical layout guardrail", () => {
  it("avoids physical left/right utilities on authenticated surfaces", () => {
    const violations: string[] = [];
    for (const directory of SURFACE_DIRECTORIES) {
      for (const file of collectTsxFiles(directory)) {
        const source = readFileSync(file, "utf8");
        for (const match of source.matchAll(PHYSICAL_UTILITY)) {
          violations.push(`${file}: ${match[0]?.trim()}`);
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
