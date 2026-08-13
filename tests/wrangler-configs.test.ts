import { readdirSync, readFileSync } from "node:fs";

import { describe, expect, it } from "vitest";

import { parseJsonc } from "../scripts/deploy-all-workers.mjs";

type WranglerConfig = {
  name?: string;
  compatibility_date?: string;
  compatibility_flags?: string[];
  observability?: {
    enabled?: boolean;
  };
  vars?: Record<string, unknown>;
  env?: Record<
    string,
    {
      vars?: Record<string, unknown>;
    }
  >;
};

function findWranglerConfigs() {
  return readdirSync(".", { withFileTypes: true })
    .filter(
      (entry) =>
        entry.isFile() &&
        entry.name.startsWith("wrangler.") &&
        entry.name.endsWith(".jsonc") &&
        entry.name !== "wrangler.jsonc",
    )
    .map((entry) => entry.name)
    .sort();
}

function readWranglerConfig(path: string) {
  return parseJsonc(readFileSync(path, "utf8")) as WranglerConfig;
}

describe("Wrangler config invariants", () => {
  const configs = findWranglerConfigs().map((path) => ({
    path,
    config: readWranglerConfig(path),
  }));

  it("keeps every worker on the same compatibility date", () => {
    const compatibilityDates = new Set(
      configs.map(({ config }) => config.compatibility_date),
    );

    expect(compatibilityDates.size).toBe(1);
    expect([...compatibilityDates][0]).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });

  it("enables nodejs compatibility for every worker", () => {
    for (const { path, config } of configs) {
      expect(config.compatibility_flags, path).toContain("nodejs_compat");
    }
  });

  it("enables observability for every worker", () => {
    for (const { path, config } of configs) {
      expect(config.observability?.enabled, path).toBe(true);
    }
  });

  it("defines staging and development environments for every worker", () => {
    for (const { path, config } of configs) {
      expect(config.env, path).toHaveProperty("staging");
      expect(config.env, path).toHaveProperty("development");
    }
  });

  it("uses the polaris name prefix for every worker", () => {
    for (const { path, config } of configs) {
      expect(config.name, path).toMatch(/^polaris-/);
    }
  });

  it("enables approved user-facing release flags in deployed environments", () => {
    const flag = "MOLECULAR_TUMOR_BOARD_RELEASE_APPROVED";
    const workerConfig = readWranglerConfig(
      "wrangler.molecular-tumor-board.jsonc",
    );
    const appConfig = readWranglerConfig("wrangler.jsonc");

    expect(appConfig.vars?.[flag]).toBe("true");
    expect(workerConfig.vars?.[flag]).toBe("true");
    expect(workerConfig.env?.staging?.vars?.[flag]).toBe("true");
    expect(workerConfig.env?.development?.vars?.[flag]).toBe("true");
    expect(appConfig.vars?.PATIENT_ASSISTANT_AI_RELEASE_APPROVED).toBe("true");
    expect(appConfig.vars?.RESEARCH_EXPORT_RELEASE_APPROVED).toBe("true");

    const exportConfig = readWranglerConfig("wrangler.exports.jsonc");
    expect(exportConfig.vars?.RESEARCH_EXPORT_RELEASE_APPROVED).toBe("true");
    expect(
      exportConfig.env?.staging?.vars?.RESEARCH_EXPORT_RELEASE_APPROVED,
    ).toBe("true");
    expect(
      exportConfig.env?.development?.vars?.RESEARCH_EXPORT_RELEASE_APPROVED,
    ).toBe("true");

    const documentConfig = readWranglerConfig("wrangler.doc.jsonc");
    expect(documentConfig.vars?.PHI_AI_PROCESSING_APPROVED).toBe("true");
    expect(documentConfig.env?.staging?.vars?.PHI_AI_PROCESSING_APPROVED).toBe(
      "true",
    );
    expect(
      documentConfig.env?.development?.vars?.PHI_AI_PROCESSING_APPROVED,
    ).toBe("true");
  });

  it("activates owner-approved trial assessment for authenticated audiences", () => {
    const flag = "TRIAL_CANDIDATE_ASSESSMENT_RELEASE_STATE";
    const evidenceFlag = "TRIAL_CANDIDATE_ASSESSMENT_RELEASE_EVIDENCE_VERIFIED";
    const ownerFlag = "TRIAL_CANDIDATE_ASSESSMENT_OWNER_ACTIVATION_APPROVED";
    const appConfig = readWranglerConfig("wrangler.jsonc");
    const workerConfig = readWranglerConfig("wrangler.trials.jsonc");

    expect(appConfig.vars?.[flag]).toBe("active");
    expect(appConfig.vars?.[evidenceFlag]).toBe("true");
    expect(appConfig.vars?.[ownerFlag]).toBe("true");
    for (const vars of [
      workerConfig.vars,
      workerConfig.env?.staging?.vars,
      workerConfig.env?.development?.vars,
    ]) {
      expect(vars?.[flag]).toBe("active");
      expect(vars?.[evidenceFlag]).toBe("true");
      expect(vars?.[ownerFlag]).toBe("true");
    }
  });

  it("activates analysis report and job runtime v2 with exact string flags", () => {
    const appConfig = readWranglerConfig("wrangler.jsonc");
    const workers = [
      [
        "ANALYSIS_REPORT_V2_GUIDELINE",
        "wrangler.guideline.jsonc",
        "LLM_JOB_RUNTIME_V2_GUIDELINE",
      ],
      [
        "ANALYSIS_REPORT_V2_SECOND_OPINION",
        "wrangler.second-opinion.jsonc",
        "LLM_JOB_RUNTIME_V2_SECOND_OPINION",
      ],
      [
        "ANALYSIS_REPORT_V2_TRIAL_MATCHER",
        "wrangler.trials.jsonc",
        "LLM_JOB_RUNTIME_V2_TRIAL_MATCHER",
      ],
      [
        "ANALYSIS_REPORT_V2_DEEP_SEARCH",
        "wrangler.deep-search.jsonc",
        undefined,
      ],
      [
        "ANALYSIS_REPORT_V2_MTB",
        "wrangler.molecular-tumor-board.jsonc",
        "LLM_JOB_RUNTIME_V2_MTB",
      ],
    ] as const;

    for (const [flag, path, runtimeFlag] of workers) {
      const worker = readWranglerConfig(path);
      expect(appConfig.vars?.[flag], flag).toBe("true");
      expect(worker.vars?.[flag], path).toBe("true");
      expect(worker.env?.staging?.vars?.[flag], `${path}:staging`).toBe("true");
      expect(worker.env?.development?.vars?.[flag], `${path}:development`).toBe(
        "true",
      );
      if (runtimeFlag) {
        expect(appConfig.vars?.[runtimeFlag], runtimeFlag).toBe("true");
        expect(worker.vars?.[runtimeFlag], path).toBe("true");
        expect(
          worker.env?.staging?.vars?.[runtimeFlag],
          `${path}:staging`,
        ).toBe("true");
        expect(
          worker.env?.development?.vars?.[runtimeFlag],
          `${path}:development`,
        ).toBe("true");
      }
    }

    const aiWorker = readWranglerConfig("wrangler.ai.jsonc");
    expect(appConfig.vars?.LLM_JOB_RUNTIME_V2_AI).toBe("true");
    expect(aiWorker.vars?.LLM_JOB_RUNTIME_V2_AI).toBe("true");
    expect(aiWorker.env?.staging?.vars?.LLM_JOB_RUNTIME_V2_AI).toBe("true");
    expect(aiWorker.env?.development?.vars?.LLM_JOB_RUNTIME_V2_AI).toBe("true");
  });

  it("keeps generated environment defaults aligned with active releases", () => {
    const manifest = JSON.parse(
      readFileSync("config/env.manifest.json", "utf8"),
    ) as {
      vars: Array<{ name: string; default: string }>;
    };
    const defaults = new Map(
      manifest.vars.map(({ name, default: value }) => [name, value]),
    );

    expect(defaults.get("TRIAL_CANDIDATE_ASSESSMENT_RELEASE_STATE")).toBe(
      "active",
    );
    for (const flag of [
      "TRIAL_CANDIDATE_ASSESSMENT_RELEASE_EVIDENCE_VERIFIED",
      "TRIAL_CANDIDATE_ASSESSMENT_OWNER_ACTIVATION_APPROVED",
      "ANALYSIS_REPORT_V2_GUIDELINE",
      "ANALYSIS_REPORT_V2_SECOND_OPINION",
      "ANALYSIS_REPORT_V2_TRIAL_MATCHER",
      "ANALYSIS_REPORT_V2_DEEP_SEARCH",
      "ANALYSIS_REPORT_V2_MTB",
      "LLM_JOB_RUNTIME_V2_AI",
      "LLM_JOB_RUNTIME_V2_GUIDELINE",
      "LLM_JOB_RUNTIME_V2_SECOND_OPINION",
      "LLM_JOB_RUNTIME_V2_TRIAL_MATCHER",
      "LLM_JOB_RUNTIME_V2_MTB",
    ]) {
      expect(defaults.get(flag), flag).toBe("true");
    }
  });
});
