import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { expect, it, vi } from "vitest";
import assignments from "../config/test-projects.json";

function listFiles(config?: string) {
  const output = execFileSync(
    process.execPath,
    [
      "node_modules/vitest/vitest.mjs",
      "list",
      "--filesOnly",
      "--json",
      ...(config ? ["--config", config] : []),
    ],
    { encoding: "utf8" },
  );
  return JSON.parse(output) as { file: string; projectName?: string }[];
}

it("assigns every discovered Vitest file exactly once and keeps production routes outside the suite", () => {
  const temp = mkdtempSync(path.join(tmpdir(), "polaris-discovery-"));
  try {
    // Independent reference discovery with the exclusions that predate projects.
    // New tests anywhere in the repository participate automatically.
    const reference = path.join(temp, "vitest-reference.mjs");
    const exclude = [
      "**/node_modules/**",
      "**/dist/**",
      "**/.react-router/**",
      "**/cypress/**",
      "**/e2e/**",
      "**/.{idea,git,cache,output,temp}/**",
      "**/app/routes/**/*.test.ts",
      "**/old_system/**",
    ];
    writeFileSync(
      reference,
      `export default ${JSON.stringify({ test: { exclude } })}`,
    );
    const baseline = listFiles(reference)
      .map(({ file }) => path.relative(process.cwd(), file))
      .sort();
    const actual = listFiles().map(({ file, projectName }) => ({
      file: path.relative(process.cwd(), file),
      projectName,
    }));
    expect(actual.map(({ file }) => file).sort()).toEqual(baseline);
    expect(baseline).not.toContain("app/routes/api/notifications.test.ts");
    const owned = Object.entries(assignments).flatMap(([name, files]) =>
      files.map((file) => [file, name] as const),
    );
    expect(new Set(owned.map(([file]) => file)).size).toBe(owned.length);
    const owner = new Map(owned);
    for (const [file] of owned) expect(baseline).toContain(file);
    for (const { file, projectName } of actual)
      expect(projectName).toBe(owner.get(file) ?? "ui");
  } finally {
    rmSync(temp, { recursive: true, force: true });
  }
}, 30_000);

it("provides a DOM and a clean binding and clock in the UI project", () => {
  expect(document.createElement("button")).toBeInstanceOf(HTMLElement);
  expect(Reflect.has(globalThis, "__CLOUDFLARE_ENV__")).toBe(false);
  expect(vi.isFakeTimers()).toBe(false);
});
