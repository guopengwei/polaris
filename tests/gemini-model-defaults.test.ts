import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";

import { describe, expect, it } from "vitest";

const DEFAULT_GEMINI_MODEL = "gemini-4-hydrogen";
const HISTORICAL_GEMINI_MODEL = ["gemini", "3.7", "flash"].join("-");
const RETIRED_GEMINI_MODELS = [
  ["gemini", "3.8", "flash"].join("-"),
  ["gemini", "3.7", "flash"].join("-"),
  ["gemini", "3.6", "flash"].join("-"),
  ["gemini", "3.5", "flash"].join("-"),
  ["gemini", "3", "flash", "preview"].join("-"),
  ["gemini", "3.1", "pro", "preview"].join("-"),
  ["gemini", "2.5", "flash"].join("-"),
] as const;

const SCAN_ROOTS = [
  "app",
  "workers",
  "scripts",
  "config",
  "tests",
  "wrangler.ai.jsonc",
  "wrangler.doc.jsonc",
  "wrangler.guideline.jsonc",
  "wrangler.jsonc",
  "wrangler.notifications.jsonc",
  "wrangler.pro-reports.jsonc",
] as const;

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
  it("uses Gemini 4 Hydrogen across model-bearing code and config", () => {
    const matches = scanFiles().flatMap((file) => {
      // Live API uses a separate model; migration assertions preserve history.
      const allowedFiles = [
        "app/routes/api/voice.live-token.ts",
        "config/env.manifest.json",
        "tests/api.voice-live-token.test.ts",
        "tests/use-voice-dictation.test.tsx",
        "tests/drizzle-meta.test.ts",
      ];
      if (allowedFiles.includes(relative(process.cwd(), file))) return [];
      const content = readFileSync(file, "utf8");
      return RETIRED_GEMINI_MODELS.filter((model) => {
        const documentIngest = [
          "workers/doc/gemini.ts",
          "tests/gemini-markdown-helper.test.ts",
        ].includes(relative(process.cwd(), file));
        if (documentIngest && model === RETIRED_GEMINI_MODELS[0]) return false;
        return content.includes(model);
      }).map((model) => `${relative(process.cwd(), file)} -> ${model}`);
    });

    expect(matches).toEqual([]);
  });

  it("keeps default Gemini model declarations pointed at Gemini 4 Hydrogen", () => {
    const requiredFiles = [
      "app/lib/config/env-schema.generated.ts",
      "workers/lib/genai/text-generation-contract.ts",
      "workers/doc/recovery-gemini.ts",
      "workers/guideline/shared.ts",
      "workers/second-opinion/shared.ts",
      "workers/trial-matcher/constants.ts",
      "app/lib/constants/molecular-tumor-board.ts",
      "workers/pro-reports/index.ts",
      "app/lib/constants/deep-search.ts",
      "app/lib/documents/structured-extraction.ts",
      "config/release-contracts.json",
    ];

    const missing = requiredFiles.filter(
      (file) => !readFileSync(file, "utf8").includes(DEFAULT_GEMINI_MODEL),
    );

    expect(missing).toEqual([]);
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
