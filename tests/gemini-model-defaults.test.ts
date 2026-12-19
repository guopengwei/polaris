import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";

import { describe, expect, it } from "vitest";

import { DEFAULT_GEMINI_MODEL } from "~/lib/gemini/model";
import manifest from "../config/env.manifest.json";
import contracts from "../config/release-contracts.json";

const HISTORICAL_GEMINI_MODEL = "gemini-3.7-flash";
const RETIRED_GEMINI_MODELS = [
  "gemini-4-hydrogen",
  "gemini-3.8-flash",
  HISTORICAL_GEMINI_MODEL,
  "gemini-3.6-flash",
  "gemini-3.5-flash",
  "gemini-3-flash-preview",
  "gemini-3.1-pro-preview",
  "gemini-2.5-flash",
] as const;

const WORKER_CONFIGS = [
  "wrangler.ai.jsonc",
  "wrangler.doc.jsonc",
  "wrangler.guideline.jsonc",
  "wrangler.jsonc",
  "wrangler.notifications.jsonc",
  "wrangler.pro-reports.jsonc",
] as const;

const SCAN_ROOTS = ["app", "workers", "scripts", "config", ...WORKER_CONFIGS];

const TEXT_EXTENSIONS = new Set([
  ".json",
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
  it("keeps retired models out of V1 generation code and config", () => {
    const matches = scanFiles().flatMap((file) => {
      const path = relative(process.cwd(), file);
      if (
        path.split("/").includes("v2") ||
        path === "scripts/release/v2-config.mjs" ||
        path === "app/lib/database/seed.sql" || // Immutable historical seed
        path === "app/routes/api/voice.live-token.ts" ||
        path === "config/env.manifest.json" // Live is checked separately
      )
        return [];
      const content = readFileSync(file, "utf8");
      return RETIRED_GEMINI_MODELS.filter((model) =>
        content.includes(model),
      ).map((model) => `${path} -> ${model}`);
    });

    expect(matches).toEqual([]);
  });

  it("uses Helium for V1 generation and retains a separate Live model", () => {
    expect(DEFAULT_GEMINI_MODEL).toBe("gemini-helium");
    const setting = (name: string) =>
      manifest.vars.find((entry) => entry.name === name)?.default;
    expect(setting("GEMINI_MODEL")).toBe(DEFAULT_GEMINI_MODEL);
    expect(setting("GEMINI_LIVE_MODEL")).toBe("gemini-3.8-flash");
    for (const family of Object.values(contracts.families)) {
      expect(family.model).toBe(DEFAULT_GEMINI_MODEL);
    }
    for (const file of WORKER_CONFIGS) {
      const bindings = readFileSync(file, "utf8").matchAll(
        /"(?:GEMINI|OPENAI)_MODEL"\s*:\s*"([^"]+)"/gu,
      );
      expect(new Set(Array.from(bindings, (match) => match[1])), file).toEqual(
        new Set([DEFAULT_GEMINI_MODEL]),
      );
    }
  });

  it("preserves historical model provenance while changing the default", () => {
    const migration = readFileSync(
      join(
        process.cwd(),
        "drizzle/0045_update_gemini_models_to_gemini_3_7_flash.sql",
      ),
      "utf8",
    );

    expect(migration).toContain('"citation_count", "model", "metadata"');
    expect(migration).not.toMatch(/UPDATE\s+`[^`]+`/u);
    expect(migration).toContain(HISTORICAL_GEMINI_MODEL);
  });

  it("does not expose Gemini names or model metadata in frontend UI", () => {
    const localizedUiFiles = [
      join(process.cwd(), "app/lib/i18n/locales"),
      join(process.cwd(), "app/lib/i18n/legal-documents"),
    ].flatMap(walkTextFiles);
    const localizedLeaks = localizedUiFiles.flatMap((file) => {
      const content = readFileSync(file, "utf8");
      return /Google Gemini|gemini-[\w.-]+/iu.test(content)
        ? [relative(process.cwd(), file)]
        : [];
    });

    expect(localizedLeaks).toEqual([]);

    const dynamicUiPatterns = [
      ["app/lib/services/deep-search-worker.server.ts", "model: row.model"],
      [
        "app/lib/services/molecular-tumor-board.server.ts",
        "agent: payload?.agent",
      ],
    ] as const;
    const dynamicUiLeaks = dynamicUiPatterns.flatMap(([file, pattern]) =>
      readFileSync(file, "utf8").includes(pattern)
        ? [`${file} -> ${pattern}`]
        : [],
    );

    expect(dynamicUiLeaks).toEqual([]);
  });

  it("does not send unsupported sampling parameters in LLM requests", () => {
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
