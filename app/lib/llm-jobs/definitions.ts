export const LLM_JOB_WORKERS = [
  "ai",
  "document",
  "deep-search",
  "molecular-tumor-board",
  "guideline",
  "second-opinion",
  "trial-matcher",
  "pro-reports",
] as const;

export type LlmJobWorker = (typeof LLM_JOB_WORKERS)[number];

export type LlmJobTypeDefinition = {
  readonly phases: readonly string[];
  readonly defaultPhase: string;
  readonly maxAttempts: number;
};

export type LlmJobWorkerDefinition = {
  readonly worker: LlmJobWorker;
  readonly queue: string;
  readonly jobTypes: Record<string, LlmJobTypeDefinition>;
};

export const LLM_JOB_DEFINITIONS = {
  ai: {
    worker: "ai",
    queue: "polaris-ai-tasks",
    jobTypes: {
      document_summary: {
        defaultPhase: "default",
        phases: ["default", "completed"],
        maxAttempts: 5,
      },
      admin_clinical_summary: {
        defaultPhase: "default",
        phases: ["default", "completed"],
        maxAttempts: 5,
      },
    },
  },
  document: {
    worker: "document",
    queue: "polaris-documents",
    jobTypes: {
      ingest: {
        defaultPhase: "queued",
        phases: [
          "queued",
          "content_ingestion",
          "gemini_extraction",
          "structured_extraction",
          "structured_skipped",
          "entity_persistence",
          "snapshot_refresh_pending",
          "superseded",
          "completed",
        ],
        maxAttempts: 5,
      },
    },
  },
  "deep-search": {
    worker: "deep-search",
    queue: "polaris-deep-search-tasks",
    jobTypes: {
      "deep-search": {
        defaultPhase: "researching",
        phases: [
          "researching",
          "research_round_1",
          "research_round_2",
          "research_round_3",
          "finalizing",
          "completed",
        ],
        maxAttempts: 3,
      },
    },
  },
  "molecular-tumor-board": {
    worker: "molecular-tumor-board",
    queue: "polaris-molecular-tumor-board",
    jobTypes: {
      molecular_tumor_board: {
        defaultPhase: "default",
        phases: [
          "default",
          "source_validation",
          "generation",
          "cleanup",
          "completed",
        ],
        maxAttempts: 3,
      },
    },
  },
  guideline: {
    worker: "guideline",
    queue: "polaris-guideline",
    jobTypes: {
      recommendation: {
        defaultPhase: "initializing",
        phases: [
          "initializing",
          "loading_context",
          "analyzing_recommendations",
          "completed",
        ],
        maxAttempts: 3,
      },
      analysis: {
        defaultPhase: "initializing",
        phases: [
          "initializing",
          "loading_context",
          "analyzing_compliance",
          "completed",
        ],
        maxAttempts: 3,
      },
    },
  },
  "second-opinion": {
    worker: "second-opinion",
    queue: "polaris-second-opinion",
    jobTypes: {
      "second-opinion": {
        defaultPhase: "initializing",
        phases: [
          "initializing",
          "loading_analysis",
          "generating_opinion",
          "completed",
        ],
        maxAttempts: 3,
      },
    },
  },
  "trial-matcher": {
    worker: "trial-matcher",
    queue: "polaris-trial-matching",
    jobTypes: {
      "trial-matching": {
        defaultPhase: "search",
        phases: ["search", "assess", "finalize", "completed"],
        maxAttempts: 3,
      },
      "single-trial-assessment": {
        defaultPhase: "assess",
        phases: ["assess", "completed"],
        maxAttempts: 3,
      },
      "trial-candidate-assessment": {
        defaultPhase: "assess",
        phases: ["assess", "publish", "completed"],
        maxAttempts: 3,
      },
    },
  },
  "pro-reports": {
    worker: "pro-reports",
    queue: "polaris-pro-reports-queue",
    jobTypes: {
      his_export: {
        defaultPhase: "default",
        phases: ["default", "generation", "storage", "completed"],
        maxAttempts: 5,
      },
      patient_education: {
        defaultPhase: "default",
        phases: ["default", "generation", "storage", "completed"],
        maxAttempts: 5,
      },
    },
  },
} as const satisfies Record<LlmJobWorker, LlmJobWorkerDefinition>;

export function isKnownLlmJobWorker(
  worker: string | null | undefined,
): worker is LlmJobWorker {
  return LLM_JOB_WORKERS.includes(worker as LlmJobWorker);
}

export function getLlmJobDefinition(
  worker: string | null | undefined,
): LlmJobWorkerDefinition | null {
  if (!isKnownLlmJobWorker(worker)) {
    return null;
  }
  return LLM_JOB_DEFINITIONS[worker];
}

export function assertKnownLlmJobPhase(
  worker: string,
  jobType: string,
  phase: string,
): void {
  const definition = getLlmJobDefinition(worker);
  if (!definition) {
    throw new Error(`Unknown LLM job worker: ${worker}`);
  }

  const jobDefinition = definition.jobTypes[jobType];
  if (!jobDefinition) {
    throw new Error(`Unknown LLM job type: ${worker}/${jobType}`);
  }

  if (!jobDefinition.phases.includes(phase)) {
    throw new Error(`Unknown LLM job phase: ${worker}/${jobType}/${phase}`);
  }
}
