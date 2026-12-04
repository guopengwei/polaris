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
  triggers?: { crons?: string[] };
  queues?: {
    producers?: Array<{ queue: string; binding: string }>;
    consumers?: Array<{
      queue: string;
      max_batch_size?: number;
      max_retries?: number;
      dead_letter_queue?: string;
    }>;
  };
  env?: Record<
    string,
    {
      vars?: Record<string, unknown>;
      triggers?: { crons?: string[] };
      queues?: WranglerConfig["queues"];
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
    // structured_allowlist_v2 approved by the operator on 2026-10-12.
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

  it("enables production Google Search for Second Opinion and Molecular Tumor Board", () => {
    const workers = [
      [
        "wrangler.deep-search.jsonc",
        "GROUNDED_EVIDENCE_V1_DEEP_SEARCH",
        "false",
      ],
      [
        "wrangler.second-opinion.jsonc",
        "GROUNDED_EVIDENCE_V1_SECOND_OPINION",
        "true",
      ],
      [
        "wrangler.molecular-tumor-board.jsonc",
        "GROUNDED_EVIDENCE_V1_MTB",
        "true",
      ],
    ] as const;

    const app = readWranglerConfig("wrangler.jsonc");
    for (const [path, flag, production] of workers) {
      const worker = readWranglerConfig(path);
      expect(worker.vars?.[flag], `${path}:production`).toBe(production);
      expect(app.vars?.[flag], flag).toBe(production);
      expect(worker.env?.staging?.vars?.[flag], `${path}:staging`).toBe("true");
      expect(worker.env?.development?.vars?.[flag], `${path}:development`).toBe(
        "true",
      );
    }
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
    expect(defaults.get("CLINICAL_TRIAL_RESULTS_EXPERIENCE")).toBe("false");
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
      "GROUNDED_EVIDENCE_V1_DEEP_SEARCH",
      "GROUNDED_EVIDENCE_V1_SECOND_OPINION",
      "GROUNDED_EVIDENCE_V1_MTB",
    ]) {
      expect(defaults.get(flag), flag).toBe("true");
    }
  });

  it("keeps the trial results redesign staging-only until production approval", () => {
    const appConfig = readWranglerConfig("wrangler.jsonc");
    expect(appConfig.vars?.CLINICAL_TRIAL_RESULTS_EXPERIENCE).toBe("false");
    expect(
      appConfig.env?.staging?.vars?.CLINICAL_TRIAL_RESULTS_EXPERIENCE,
    ).toBe("true");
  });

  it("enables only v5 assessment generation in staging", () => {
    const v2Flag = "TRIAL_CANDIDATE_ASSESSMENT_V2_STAGING";
    const v3Flag = "TRIAL_CANDIDATE_ASSESSMENT_V3_STAGING";
    const v4Flag = "TRIAL_CANDIDATE_ASSESSMENT_V4_STAGING";
    const v5Flag = "TRIAL_CANDIDATE_ASSESSMENT_V5_STAGING";
    const appConfig = readWranglerConfig("wrangler.jsonc");
    const workerConfig = readWranglerConfig("wrangler.trials.jsonc");

    expect(appConfig.vars?.[v2Flag]).toBe("false");
    expect(appConfig.vars?.[v3Flag]).toBe("false");
    expect(appConfig.env?.staging?.vars?.[v2Flag]).toBe("false");
    expect(appConfig.env?.staging?.vars?.[v3Flag]).toBe("false");
    expect(appConfig.vars?.[v4Flag]).toBe("false");
    expect(appConfig.env?.staging?.vars?.[v4Flag]).toBe("false");
    expect(appConfig.vars?.[v5Flag]).toBe("false");
    expect(appConfig.env?.staging?.vars?.[v5Flag]).toBe("true");
    expect(workerConfig.vars?.[v2Flag]).toBe("false");
    expect(workerConfig.vars?.[v3Flag]).toBe("false");
    expect(workerConfig.env?.staging?.vars?.[v2Flag]).toBe("false");
    expect(workerConfig.env?.staging?.vars?.[v3Flag]).toBe("false");
    expect(workerConfig.vars?.[v4Flag]).toBe("false");
    expect(workerConfig.env?.staging?.vars?.[v4Flag]).toBe("false");
    expect(workerConfig.vars?.[v5Flag]).toBe("false");
    expect(workerConfig.env?.staging?.vars?.[v5Flag]).toBe("true");
    expect(workerConfig.env?.development?.vars?.[v2Flag]).toBe("false");
    expect(workerConfig.env?.development?.vars?.[v3Flag]).toBe("false");
    expect(workerConfig.env?.development?.vars?.[v4Flag]).toBe("false");
    expect(workerConfig.env?.development?.vars?.[v5Flag]).toBe("false");
  });

  it("keeps governed report queues on one-message, three-attempt delivery with recovery schedules", () => {
    for (const path of [
      "wrangler.guideline.jsonc",
      "wrangler.second-opinion.jsonc",
      "wrangler.trials.jsonc",
      "wrangler.molecular-tumor-board.jsonc",
    ]) {
      const config = readWranglerConfig(path);
      for (const queues of [config.queues, config.env?.staging?.queues]) {
        const consumer = queues?.consumers?.[0];
        expect(consumer?.max_batch_size, path).toBe(1);
        expect(consumer?.max_retries, path).toBe(2);
        expect(consumer?.dead_letter_queue, path).toMatch(/dead-letter/);
        expect(
          queues?.producers?.some(
            ({ binding }) => binding === "ANALYSIS_ORCHESTRATION_EVENTS",
          ),
          path,
        ).toBe(true);
      }
      expect(config.triggers?.crons, path).toContain("* * * * *");
      expect(config.env?.staging?.triggers?.crons, path).toContain("* * * * *");
    }

    const app = readWranglerConfig("wrangler.jsonc");
    expect(app.vars?.RUN_ALL_ORCHESTRATION_V2).toBe("true");
    expect(app.vars?.RUN_ALL_ORCHESTRATION_V2_PERCENT).toBe("5");
    expect(app.env?.staging?.vars?.RUN_ALL_ORCHESTRATION_V2).toBe("true");
    expect(app.env?.staging?.vars?.RUN_ALL_ORCHESTRATION_V2_PERCENT).toBe(
      "100",
    );
    for (const queues of [app.queues, app.env?.staging?.queues]) {
      const consumer = queues?.consumers?.find(({ queue }) =>
        queue.includes("analysis-orchestration-events"),
      );
      expect(consumer).toMatchObject({ max_batch_size: 1, max_retries: 2 });
      expect(consumer?.dead_letter_queue).toMatch(/dead-letter/);
    }

    const deepSearch = readWranglerConfig("wrangler.deep-search.jsonc");
    for (const queues of [deepSearch.queues, deepSearch.env?.staging?.queues]) {
      const consumer = queues?.consumers?.[0];
      expect(consumer).toMatchObject({ max_batch_size: 1, max_retries: 2 });
    }
  });

  it("delivers document ingestion batches of five with enough parallel processing capacity", () => {
    const config = readWranglerConfig("wrangler.doc.jsonc");
    for (const environment of [config, config.env?.staging]) {
      const consumer = environment?.queues?.consumers?.[0];
      expect(consumer?.max_batch_size).toBe(5);
      expect(
        Number(environment?.vars?.DOC_WORKER_CONCURRENCY),
      ).toBeGreaterThanOrEqual(5);
      expect(consumer?.max_retries).toBe(4);
      expect(consumer?.dead_letter_queue).toMatch(/dead-letter/);
    }
  });
});
