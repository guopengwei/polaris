import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";

import { describe, expect, it } from "vitest";

const DEFAULT_GEMINI_MODEL = "gemini-3.6-flash";
const RETIRED_GEMINI_MODELS = [
  ["gemini", "3.5", "flash"].join("-"),
  ["gemini", "3", "flash", "preview"].join("-"),
  ["gemini", "3.1", "pro", "preview"].join("-"),
  ["gemini", "2.5", "flash"].join("-"),
] as const;

const SCAN_ROOTS = [
  "app",
  "workers",
  "scripts",
  "docs",
  "tests",
  "drizzle/0034_update_gemini_models_to_gemini_3_6_flash.sql",
  "drizzle/meta/0034_snapshot.json",
  "wrangler.ai.jsonc",
  "wrangler.doc.jsonc",
  "wrangler.guideline.jsonc",
  "wrangler.jsonc",
  "wrangler.notifications.jsonc",
  "wrangler.pro-reports.jsonc",
] as const;

const TEXT_EXTENSIONS = new Set([
  ".jsonc",
  ".md",
  ".mjs",
  ".sql",
  ".ts",
  ".tsx",
]);

const EXCLUDED_DIRS = new Set([
  ".git",
  ".wrangler",
  "build",
  "coverage",
  "node_modules",
]);

describe("Gemini model defaults", () => {
  it("uses Gemini 3.6 Flash across model-bearing code and config", () => {
    const matches = scanFiles().flatMap((file) => {
      const content = readFileSync(file, "utf8");
      return RETIRED_GEMINI_MODELS.filter((model) =>
        content.includes(model),
      ).map((model) => `${relative(process.cwd(), file)} -> ${model}`);
    });

    expect(matches).toEqual([]);
  });

  it("keeps default Gemini model declarations pointed at Gemini 3.6 Flash", () => {
    const requiredFiles = [
      "app/lib/env.server.ts",
      "workers/ai/adapters/gemini.ts",
      "workers/doc/gemini.ts",
      "workers/doc/recovery-gemini.ts",
      "workers/guideline/shared.ts",
      "workers/second-opinion/shared.ts",
      "workers/trial-matcher/constants.ts",
      "workers/molecular-tumor-board/constants.ts",
      "workers/pro-reports/index.ts",
      "app/lib/constants/deep-search.ts",
      "app/lib/documents/structured-extraction.ts",
    ];

    const missing = requiredFiles.filter(
      (file) => !readFileSync(file, "utf8").includes(DEFAULT_GEMINI_MODEL),
    );

    expect(missing).toEqual([]);
  });

  it("does not override Gemini 3.x sampling defaults in LLM requests", () => {
    const samplingOverridePattern = /\b(?:topP|topK|temperature)\s*:/u;
    const sourceFiles = scanFiles().filter(
      (file) =>
        file.startsWith(join(process.cwd(), "app")) ||
        file.startsWith(join(process.cwd(), "workers")) ||
        file.startsWith(join(process.cwd(), "scripts")),
    );
    const matches = sourceFiles.flatMap((file) => {
      const content = readFileSync(file, "utf8");
      const match = content.match(samplingOverridePattern);
      return match ? [`${relative(process.cwd(), file)} -> ${match[0]}`] : [];
    });

    expect(matches).toEqual([]);
  });
});

function scanFiles(): string[] {
  return SCAN_ROOTS.flatMap((scanRoot) => {
    const absolute = join(process.cwd(), scanRoot);
    if (!existsSync(absolute)) {
      return [];
    }
    return statSync(absolute).isDirectory()
      ? walkTextFiles(absolute)
      : isTextFile(absolute)
        ? [absolute]
        : [];
  });
}

function walkTextFiles(directory: string): string[] {
  return readdirSync(directory).flatMap((entry) => {
    if (EXCLUDED_DIRS.has(entry)) {
      return [];
    }
    const absolute = join(directory, entry);
    const stat = statSync(absolute);
    if (stat.isDirectory()) {
      return walkTextFiles(absolute);
    }
    return stat.isFile() && isTextFile(absolute) ? [absolute] : [];
  });
}

function isTextFile(file: string): boolean {
  const dotIndex = file.lastIndexOf(".");
  return dotIndex >= 0 && TEXT_EXTENSIONS.has(file.slice(dotIndex));
}
