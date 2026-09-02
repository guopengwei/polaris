import { getGovernedRetryDelaySeconds } from "../shared/retry-policy";

export const MOLECULAR_TUMOR_BOARD_QUEUE_NAME = "polaris-molecular-tumor-board";
export const MOLECULAR_TUMOR_BOARD_TASK_TYPE = "molecular_tumor_board";
export const MOLECULAR_TUMOR_BOARD_MODEL = "gemini-3.8-flash" as const;
export const GOOGLE_SEARCH_TOOL = { googleSearch: {} } as const;
export const PROMPT_VERSION = 5;
export const ENHANCED_PROMPT_VERSION = 6;
export const GROUNDED_PROMPT_VERSION = 7;
export const LEGACY_PROMPT_VERSION = 4;
export const MAX_QUEUE_ATTEMPTS = 3;
export function getRetryDelaySeconds(attempts: number, error?: Error): number {
  return getGovernedRetryDelaySeconds(attempts, error);
}
export const DEFAULT_MAX_PROCESSING_SECONDS = 45 * 60;
export const DEFAULT_MAX_TOTAL_SECONDS = 6 * 60 * 60;
export const MTB_PROMPT_V5_FLAG = "MTB_PROMPT_V5";
export const MTB_TWO_PASS_EXTRACTION_FLAG = "MTB_TWO_PASS_EXTRACTION";
